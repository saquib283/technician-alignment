import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Raw text is required' }, { status: 400 });
    }

    const prompt = `Take the following raw speech-to-text transcript and refine it into a clean, professional, and grammatically correct sentence or paragraph. 
    Remove filler words (like 'um', 'uh'). Do not add any new information. 
    Output ONLY the refined text with no markdown formatting or extra commentary.
    
    Transcript:
    "${text}"`;

    let response;
    let attempt = 0;
    while (attempt < 3) {
      try {
        response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
        });
        break; // Success
      } catch (err: any) {
        attempt++;
        if (attempt >= 3 || (err?.status !== 503 && err?.status !== 429)) {
          throw err;
        }
        await new Promise(r => setTimeout(r, 1000 * attempt)); // wait
      }
    }

    let refinedText = text;
    try {
      const rawText = response?.choices[0]?.message?.content?.trim();
      if (rawText) {
        refinedText = rawText.replace(/^"|"$/g, '').trim(); // Remove quotes if added
      }
    } catch (e) {
      console.error('Failed to parse AI refinement', e);
    }

    return NextResponse.json({ refinedText });
  } catch (error) {
    console.error('STT Refinement error:', error);
    return NextResponse.json({ error: 'Failed to refine text' }, { status: 500 });
  }
}
