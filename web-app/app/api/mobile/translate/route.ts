import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text, texts, targetLang } = body;

    const inputTexts = texts || (text ? [text] : []);

    if (!inputTexts.length || !targetLang) {
      return NextResponse.json({ error: 'texts and targetLang are required' }, { status: 400 });
    }

    if (targetLang === 'en') {
      return NextResponse.json({ translatedTexts: inputTexts, translatedText: inputTexts[0] });
    }

    const prompt = `Translate the following JSON array of strings to the language code '${targetLang}'. 
    IMPORTANT INSTRUCTIONS:
    - Provide a completely user-friendly translation in simple layman's terms.
    - Avoid complex technical jargon or overly formal language.
    - Make it conversational and extremely easy to understand for everyday people.
    
    Output ONLY a valid JSON array of translated strings in the exact same order. Do not include markdown formatting or any other text.
    
    Strings: ${JSON.stringify(inputTexts)}`;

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

    let translatedTexts = inputTexts;
    try {
      const rawText = response?.choices[0]?.message?.content?.trim() || '[]';
      // Strip markdown code block if present
      const cleanJson = rawText.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
      translatedTexts = JSON.parse(cleanJson);
      if (!Array.isArray(translatedTexts) || translatedTexts.length !== inputTexts.length) {
        translatedTexts = inputTexts; // fallback
      }
    } catch (e) {
      console.error('Failed to parse translation JSON', e);
      translatedTexts = inputTexts; // fallback
    }

    return NextResponse.json({ 
      translatedTexts,
      translatedText: translatedTexts[0] 
    });
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json({ error: 'Failed to translate' }, { status: 500 });
  }
}
