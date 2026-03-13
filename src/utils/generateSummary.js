import { GEMINI_MODEL, generateWithGemini } from './gemini';

function cleanText(text) {
  return text
    .replace(/\s+/g, ' ')
    .trim();
}

export async function generateSummary(documentText, onProgress) {
  const normalized = cleanText(documentText);
  if (!normalized || normalized.length < 50) {
    throw new Error('Document text is too short to summarize.');
  }

  const prompt = `You are an expert study assistant.
Summarize the document below for a learner.

Return in this exact plain-text format:
TITLE: <short title>
SUMMARY:
- <bullet 1>
- <bullet 2>
- <bullet 3>
- <bullet 4>
- <bullet 5>
KEYWORDS: <comma separated keywords>

Rules:
- Keep summary concise but complete.
- Prefer simple, student-friendly language.
- If document has sections, capture the most important section-level ideas.
- Do not add facts not present in the input.

DOCUMENT:
"""
${normalized.slice(0, 30000)}
"""`;

  onProgress?.(`Summarizing with ${GEMINI_MODEL}...`);
  return generateWithGemini(prompt, onProgress);
}
