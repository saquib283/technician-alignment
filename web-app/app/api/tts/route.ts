import { NextResponse } from 'next/server';
import OpenAI from 'openai';

let openai: OpenAI | null = null;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const text = searchParams.get('text');
  
  if (!text) {
    return new NextResponse('Missing text', { status: 400 });
  }

  if (!process.env.OPEN_AI_API_KEY) {
    return new NextResponse('OPEN_AI_API_KEY is not set', { status: 500 });
  }

  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });
  }

  try {
    const mp3 = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'nova',
      response_format: 'mp3',
      input: text,
    });
    
    // We can stream the arrayBuffer directly to the client
    const buffer = Buffer.from(await mp3.arrayBuffer());
    
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours to save API calls
      },
    });
  } catch (error) {
    console.error('TTS API Error:', error);
    return new NextResponse('Error generating speech', { status: 500 });
  }
}
