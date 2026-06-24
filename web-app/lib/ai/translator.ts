import OpenAI from 'openai';

// Initialize the OpenAI client lazily
let openai: OpenAI | null = null;

/**
 * Dynamically translates a batch of text values into the target language.
 *
 * @param contentToTranslate A flat map of key -> string to translate
 * @param targetLanguage The target language code (e.g., 'es', 'hi')
 * @returns A promise that resolves to the same map with translated strings
 */
export async function translateTextBatch(
  contentToTranslate: Record<string, string>,
  targetLanguage: string
): Promise<Record<string, string>> {
  if (!process.env.OPEN_AI_API_KEY) {
    console.warn('OPEN_AI_API_KEY is not set. Skipping translation.');
    return contentToTranslate;
  }

  // If there's nothing to translate, return early
  if (Object.keys(contentToTranslate).length === 0) {
    return contentToTranslate;
  }

  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });
  }

  try {
    const prompt = `
You are a helpful translator for field service technicians. Translate the values of the following JSON object into ${targetLanguage}. 
CRITICAL: Use simple, everyday, user-friendly language. Avoid formal, strict, or heavy technical jargon.
Make the translation sound natural, conversational, and easy to understand for a local field worker.
Do not alter the JSON keys. Return ONLY valid JSON.

JSON:
${JSON.stringify(contentToTranslate, null, 2)}
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const text = response.choices[0]?.message?.content;

    if (!text) {
      throw new Error('No text returned from OpenAI');
    }

    const translatedObject = JSON.parse(text);
    return translatedObject;
  } catch (error) {
    console.error('Translation error:', error);
    // Fail gracefully: if translation fails, return the original English text
    return contentToTranslate;
  }
}
