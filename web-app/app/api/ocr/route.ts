import { NextResponse } from 'next/server';
import { getApiSession, apiError } from '@/lib/api-auth';

/**
 * POST /api/ocr — Extract text from ID card image
 * 
 * Pluggable OCR provider via OCR_PROVIDER env var:
 * - 'google_vision': Google Cloud Vision API (requires GOOGLE_VISION_API_KEY)
 * - 'aws_textract': AWS Textract (requires AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
 * - 'custom': Custom OCR API (requires OCR_ENDPOINT)
 * - 'openai': OpenAI Vision API (requires OPEN_AI_API_KEY)
 * - default: Mock response (development mode)
 */
import OpenAI from 'openai';

export async function POST(request: Request) {
  const session = await getApiSession(request);
  
  let isValidToken = false;
  const onboardToken = request.headers.get('x-onboard-token');
  if (onboardToken) {
    const { prisma } = await import('@/lib/prisma');
    const tokenRecord = await prisma.onboardToken.findUnique({ where: { token: onboardToken } });
    if (tokenRecord && !tokenRecord.used && tokenRecord.expiresAt > new Date()) {
      isValidToken = true;
    }
  }

  if (!session?.user && !isValidToken) {
    return apiError('Unauthorized', 'UNAUTHORIZED', 401);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const provider = process.env.OCR_PROVIDER || 'mock';
    let extractedData: OcrResult;

    switch (provider) {
      case 'google_vision': {
        extractedData = await processWithGoogleVision(file);
        break;
      }
      case 'aws_textract': {
        extractedData = await processWithAwsTextract(file);
        break;
      }
      case 'custom': {
        extractedData = await processWithCustomEndpoint(file);
        break;
      }
      case 'openai': {
        extractedData = await processWithOpenAi(file);
        break;
      }
      default: {
        // Mock response for development
        await new Promise(resolve => setTimeout(resolve, 500));
        extractedData = {
          name: '',
          idNumber: '',
          dob: '',
          address: '',
          rawText: 'Mock OCR — set OCR_PROVIDER env to enable real extraction',
          confidence: 0,
          raw: {},
        };
      }
    }

    return NextResponse.json(extractedData);
  } catch (error: unknown) {
    console.error('OCR Error:', error);
    return NextResponse.json({ error: 'Failed to process ID card' }, { status: 500 });
  }
}

// ─── Types ─────────────────────────────────────────────────

interface OcrResult {
  name: string;
  idNumber: string;
  dob: string;
  address: string;
  rawText?: string;
  confidence?: number;
  raw?: unknown; // Raw provider response for storage in ocrRawJson
}

// ─── Google Vision Provider ────────────────────────────────

async function processWithGoogleVision(file: File): Promise<OcrResult> {
  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_VISION_API_KEY is not configured');

  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString('base64');

  const response = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [{
          image: { content: base64 },
          features: [{ type: 'TEXT_DETECTION' }],
        }],
      }),
    }
  );

  const data = await response.json();
  const textAnnotations = data.responses?.[0]?.textAnnotations;
  const fullText = textAnnotations?.[0]?.description || '';

  return {
    ...extractFieldsFromText(fullText),
    rawText: fullText,
    confidence: textAnnotations?.[0]?.confidence || 0,
    raw: data,
  };
}

// ─── AWS Textract Provider ─────────────────────────────────

async function processWithAwsTextract(file: File): Promise<OcrResult> {
  const accessKey = process.env.AWS_ACCESS_KEY_ID;
  const secretKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || 'ap-south-1';

  if (!accessKey || !secretKey) throw new Error('AWS credentials not configured');

  const bytes = await file.arrayBuffer();
  const docBytes = Buffer.from(bytes).toString('base64');

  // Use AWS Textract REST API with SigV4 signing
  const host = `textract.${region}.amazonaws.com`;
  const endpoint = `https://${host}`;
  const service = 'textract';
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  const payload = JSON.stringify({
    Document: { Bytes: docBytes },
  });

  // Create canonical request for SigV4
  const crypto = await import('crypto');
  const payloadHash = crypto.createHash('sha256').update(payload).digest('hex');

  const canonicalHeaders = `content-type:application/x-amz-json-1.1\nhost:${host}\nx-amz-date:${amzDate}\nx-amz-target:Textract.DetectDocumentText\n`;
  const signedHeaders = 'content-type;host;x-amz-date;x-amz-target';

  const canonicalRequest = [
    'POST', '/', '', canonicalHeaders, signedHeaders, payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256', amzDate, credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  // Derive signing key
  const kDate = crypto.createHmac('sha256', `AWS4${secretKey}`).update(dateStamp).digest();
  const kRegion = crypto.createHmac('sha256', kDate).update(region).digest();
  const kService = crypto.createHmac('sha256', kRegion).update(service).digest();
  const kSigning = crypto.createHmac('sha256', kService).update('aws4_request').digest();
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Date': amzDate,
      'X-Amz-Target': 'Textract.DetectDocumentText',
      'Authorization': authHeader,
    },
    body: payload,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AWS Textract error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const blocks = data.Blocks || [];
  const lines = blocks
    .filter((b: any) => b.BlockType === 'LINE')
    .map((b: any) => b.Text)
    .filter(Boolean);

  const fullText = lines.join('\n');
  const avgConfidence = blocks
    .filter((b: any) => b.Confidence)
    .reduce((sum: number, b: any, _: number, arr: any[]) => sum + b.Confidence / arr.length, 0);

  return {
    ...extractFieldsFromText(fullText),
    rawText: fullText,
    confidence: Math.round(avgConfidence * 100) / 100,
    raw: data,
  };
}

// ─── Custom Endpoint Provider ──────────────────────────────

async function processWithCustomEndpoint(file: File): Promise<OcrResult> {
  const endpoint = process.env.OCR_ENDPOINT;
  if (!endpoint) throw new Error('OCR_ENDPOINT is not configured');

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(endpoint, { method: 'POST', body: formData });
  const data = await response.json();

  return {
    name: data.name || '',
    idNumber: data.idNumber || data.id_number || '',
    dob: data.dob || data.date_of_birth || '',
    address: data.address || '',
    rawText: data.rawText || data.raw_text || '',
    confidence: data.confidence || 0,
    raw: data,
  };
}

// ─── OpenAI Vision Provider ─────────────────────────────────

async function processWithOpenAi(file: File): Promise<OcrResult> {
  const apiKey = process.env.OPEN_AI_API_KEY;
  if (!apiKey) throw new Error('OPEN_AI_API_KEY is not configured');

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const base64 = buffer.toString('base64');
  const mimeType = file.type || 'image/jpeg';
  const dataUrl = `data:${mimeType};base64,${base64}`;

  const openai = new OpenAI({ apiKey });

  const prompt = `You are a highly accurate data extraction assistant. Analyze the provided image of an identity document (e.g., Aadhaar, PAN card, Driver's License, or similar) and extract the following information.

Return EXACTLY a JSON object with these keys (and no markdown formatting outside the JSON):
- "name": The full name of the individual.
- "idNumber": The primary identification number on the document.
- "dob": The date of birth, formatted consistently if possible.
- "address": The full address, if present on the document.

If a field is not found or unreadable, return an empty string for that field. Do not include any extra explanatory text.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          {
            type: 'image_url',
            image_url: {
              url: dataUrl,
              detail: 'high',
            },
          },
        ],
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned empty response');
  }

  const parsed = JSON.parse(content);

  return {
    name: parsed.name || '',
    idNumber: parsed.idNumber || parsed.id_number || '',
    dob: parsed.dob || parsed.date_of_birth || '',
    address: parsed.address || '',
    rawText: content,
    confidence: 0.95, // Mock confidence as OpenAI does not return token confidence for Vision yet
    raw: parsed,
  };
}

// ─── Text Field Extraction ─────────────────────────────────

function extractFieldsFromText(text: string): { name: string; idNumber: string; dob: string; address: string } {
  // Aadhaar pattern: 4 groups of 4 digits
  const aadhaarMatch = text.match(/\d{4}\s?\d{4}\s?\d{4}/);
  // PAN pattern: 5 letters + 4 digits + 1 letter
  const panMatch = text.match(/[A-Z]{5}\d{4}[A-Z]/);
  // Date pattern
  const dobMatch = text.match(/\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4}/);

  return {
    name: '', // Name extraction requires NLP — left for provider-specific parsing
    idNumber: aadhaarMatch?.[0] || panMatch?.[0] || '',
    dob: dobMatch?.[0] || '',
    address: '',
  };
}
