import { generateWithGemini, GEMINI_MODEL } from './gemini';

function buildPrompt(text, count) {
  const snippet = text.slice(0, 14000);
  return `You are an expert educator. Read the following document and create ${count} high-quality flashcards to help a student study and memorise the key concepts.

Rules:
- "front": a short, clear question or key term (max 12 words).
- "back": concise, complete explanation (max 70 words).
- Cover definitions, processes, formulas, comparisons, key facts.
- Return ONLY valid JSON array. No markdown, no extra text.

Format:
[{"front":"...","back":"..."},{"front":"...","back":"..."}]

Document:
${snippet}`;
}

export async function generateFlashcards(text, count = 20, onProgress) {
  const prompt = buildPrompt(text, count);
  onProgress?.(`Generating flashcards with ${GEMINI_MODEL}...`);

  const raw = await generateWithGemini(prompt, onProgress);
  const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

  let cards;
  try {
    cards = JSON.parse(clean);
  } catch {
    const match = clean.match(/\[[\s\S]*\]/);
    if (!match) {
      throw new Error('Gemini returned unreadable flashcard output.');
    }
    cards = JSON.parse(match[0]);
  }

  const validCards = (Array.isArray(cards) ? cards : [])
    .filter(item => item && typeof item.front === 'string' && typeof item.back === 'string')
    .map(item => ({ front: item.front.trim(), back: item.back.trim() }))
    .filter(item => item.front && item.back);

  if (!validCards.length) {
    throw new Error('No valid flashcards were generated.');
  }

  return validCards;
}
