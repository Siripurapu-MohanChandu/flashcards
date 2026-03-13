/* ------------------------------------------------------------------ PDF ---- */
export async function extractFromPDF(file) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
  const pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.mjs?url');
  GlobalWorkerOptions.workerSrc = pdfjsWorker.default;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => item.str).join(' ');
    fullText += `${pageText}\n`;
  }
  return fullText.trim();
}

/* ------------------------------------------------------------------ DOCX --- */
export async function extractFromDOCX(file) {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value.trim();
}

/* ------------------------------------------------------------------ PPTX --- */
export async function extractFromPPTX(file) {
  const JSZip = (await import('jszip')).default;
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);

  const slideFiles = Object.keys(zip.files)
    .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0));

  const slidesText = [];
  for (const slideName of slideFiles) {
    const xml = await zip.files[slideName].async('text');
    const matches = xml.matchAll(/<a:t[^>]*>([^<]+)<\/a:t>/g);
    const text = [...matches].map(match => match[1]).join(' ').trim();
    if (text) slidesText.push(text);
  }

  return slidesText.join('\n').trim();
}

/* ------------------------------------------------------------------ TXT ---- */
export function extractFromTXT(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = event => resolve(String(event.target?.result ?? '').trim());
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

/* ---------------------------------------------------------------- Dispatch -- */
export async function extractTextFromFile(file, onProgress) {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  onProgress?.(`Reading ${file.name}...`);

  let text = '';
  if (ext === 'pdf') text = await extractFromPDF(file);
  else if (ext === 'docx') text = await extractFromDOCX(file);
  else if (ext === 'pptx') text = await extractFromPPTX(file);
  else if (['txt', 'md', 'csv'].includes(ext)) text = await extractFromTXT(file);
  else throw new Error(`Unsupported file format: .${ext}`);

  if (!text || text.length < 20) {
    throw new Error(`No meaningful text extracted from ${file.name}`);
  }

  onProgress?.(`Extracted ${text.length.toLocaleString()} characters from ${file.name}`);
  return text;
}
