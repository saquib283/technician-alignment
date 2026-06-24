'use server';

import OpenAI from 'openai';

let openai: OpenAI | null = null;

export async function summarizeSpeechAction(rawText: string, targetLanguage: string) {
  if (!process.env.OPEN_AI_API_KEY) {
    throw new Error('OPEN_AI_API_KEY is not set');
  }

  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });
  }

  const prompt = `
You are an AI assistant for a field service technician platform. 
A technician has just spoken into their microphone to explain why they cannot complete a specific task.
The raw voice transcript is messy, potentially ungrammatical, and spoken in their native language.

Your job is to clean up, summarize, and translate this transcript into two separate strings:
1. "englishSummary": A concise, clear, and professional summary in English. This will be saved in the database for the Admins/HR to read.
2. "localizedSummary": A natural-sounding, clear summary in the technician's target language (${targetLanguage}). This will be displayed on the technician's screen.

Ensure both summaries capture the exact reason why the task cannot be completed without losing technical details.

Raw Voice Transcript:
"${rawText}"

Return a JSON object with keys "englishSummary" and "localizedSummary".
  `;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const text = response.choices[0]?.message?.content;

    if (!text) {
      throw new Error('No response from AI');
    }

    const data = JSON.parse(text);
    return data;
  } catch (error: any) {
    console.error('Speech Summarization Error:', error?.message || error);
    // Graceful fallback when hitting API rate limits:
    // Return the raw text exactly as spoken so the user isn't blocked from submitting.
    return {
      englishSummary: rawText,
      localizedSummary: rawText
    };
  }
}

export async function translateToEnglishAction(rawText: string) {
  if (!process.env.OPEN_AI_API_KEY) {
    return rawText;
  }
  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });
  }

  const prompt = `
You are an AI assistant. Please translate the following text into clear, professional English. If the text is already in English, just return it exactly as is, maybe fixing minor typos.
Return ONLY the english string, no json.
Text: "${rawText}"
  `;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });
    return response.choices[0]?.message?.content?.trim() || rawText;
  } catch (error) {
    console.error('Translation Error:', error);
    return rawText;
  }
}

export async function generateSpeechAction(text: string) {
  if (!process.env.OPEN_AI_API_KEY) {
    throw new Error('OPEN_AI_API_KEY is not set');
  }
  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });
  }

  try {
    const mp3 = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'nova',
      response_format: 'aac',
      input: text,
    });
    
    const buffer = Buffer.from(await mp3.arrayBuffer());
    return buffer.toString('base64');
  } catch (error) {
    console.error('Speech Generation Error:', error);
    throw new Error('Failed to generate speech');
  }
}
