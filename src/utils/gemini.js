import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export const GEMINI_MODEL = 'gemini-3-flash-preview';

const BEST_GENERATION_CONFIG = {
  temperature: 0.35,
  topP: 0.9,
  topK: 40,
  maxOutputTokens: 8192,
};

export async function generateWithGemini(prompt, onProgress) {
  if (!API_KEY) {
    throw new Error('Gemini API key is not configured. Set VITE_GEMINI_API_KEY in .env.local');
  }

  onProgress?.(`Using ${GEMINI_MODEL}...`);

  const genAI = new GoogleGenerativeAI(API_KEY);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: BEST_GENERATION_CONFIG,
  });

  const result = await model.generateContent(prompt);
  const text = result?.response?.text?.()?.trim?.() ?? '';

  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return text;
}
