import { translateTextBatch } from './translator';
import crypto from 'crypto';

// In-memory cache: targetLang_hash(text) -> translated text
const translationCache = new Map<string, string>();

function getHash(text: string): string {
  return crypto.createHash('md5').update(text).digest('hex');
}

/**
 * Dynamically translates specified fields of an object or array of objects using AI.
 * 
 * @param data The data object or array of objects
 * @param targetLanguage The target language code (e.g., 'hi')
 * @param fieldsToTranslate Array of property keys to translate (e.g., ['description', 'name'])
 * @returns Translated data
 */
export async function translateData<T>(
  data: T,
  targetLanguage: string,
  fieldsToTranslate: string[]
): Promise<T> {
  if (!targetLanguage || targetLanguage.toLowerCase().startsWith('en')) {
    return data;
  }

  // 1. Collect all unique strings that need translation
  const stringsToTranslate = new Map<string, string>(); // hash -> original text

  function traverseAndCollect(obj: any) {
    if (!obj || typeof obj !== 'object') return;

    if (Array.isArray(obj)) {
      obj.forEach(item => traverseAndCollect(item));
    } else {
      for (const [key, value] of Object.entries(obj)) {
        if (fieldsToTranslate.includes(key) && typeof value === 'string' && value.trim() !== '') {
          const hash = getHash(value);
          if (!translationCache.has(`${targetLanguage}_${hash}`)) {
            stringsToTranslate.set(hash, value);
          }
        }
        traverseAndCollect(value);
      }
    }
  }

  traverseAndCollect(data);

  // 2. Perform AI Translation if there are un-cached strings
  if (stringsToTranslate.size > 0) {
    const batchObj: Record<string, string> = {};
    Array.from(stringsToTranslate.entries()).forEach(([hash, text]) => {
      batchObj[hash] = text;
    });

    const translatedBatch = await translateTextBatch(batchObj, targetLanguage);

    // Update cache
    for (const [hash, translatedText] of Object.entries(translatedBatch)) {
      if (translatedText && typeof translatedText === 'string') {
        translationCache.set(`${targetLanguage}_${hash}`, translatedText);
      }
    }
  }

  // 3. Reconstruct data with translated strings
  // Deep clone to avoid mutating original
  const clonedData = JSON.parse(JSON.stringify(data));

  function traverseAndReplace(obj: any) {
    if (!obj || typeof obj !== 'object') return;

    if (Array.isArray(obj)) {
      obj.forEach(item => traverseAndReplace(item));
    } else {
      for (const [key, value] of Object.entries(obj)) {
        if (fieldsToTranslate.includes(key) && typeof value === 'string' && value.trim() !== '') {
          const hash = getHash(value);
          const translatedValue = translationCache.get(`${targetLanguage}_${hash}`);
          if (translatedValue) {
            obj[key] = translatedValue;
          }
        }
        traverseAndReplace(value);
      }
    }
  }

  traverseAndReplace(clonedData);

  return clonedData as T;
}
