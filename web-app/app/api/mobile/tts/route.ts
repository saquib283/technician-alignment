import { NextResponse } from 'next/server';
import * as googleTTS from 'google-tts-api';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text, lang } = body;

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    // google-tts-api expects short language codes like 'en', 'hi', 'ur'
    // Flutter might send 'en-US', so we split and take the first part
    const languageCode = (lang || 'en').split('-')[0];

    const audioData = await googleTTS.getAllAudioBase64(text, {
      lang: languageCode,
      slow: false,
      host: 'https://translate.google.com',
      timeout: 10000,
      splitPunct: ',.?',
    });

    const buffers = audioData.map(result => Buffer.from(result.base64, 'base64'));
    const concatenatedBuffer = Buffer.concat(buffers);
    const finalBase64 = concatenatedBuffer.toString('base64');

    return NextResponse.json({
      audioBase64: finalBase64
    });
  } catch (error) {
    console.error('TTS error:', error);
    return NextResponse.json({ error: 'Failed to generate TTS audio' }, { status: 500 });
  }
}
