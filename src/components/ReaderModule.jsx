import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Volume2, VolumeX, Sparkles, UploadCloud } from 'lucide-react';
import { extractTextFromFile } from '../utils/extractText';
import { generateSummary } from '../utils/generateSummary';
import './ReaderModule.css';

export default function ReaderModule() {
  const [files, setFiles] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [documentText, setDocumentText] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loadingText, setLoadingText] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [readMode, setReadMode] = useState('summary'); // summary | full

  const [isReading, setIsReading] = useState(false);
  const utteranceRef = useRef(null);
  const fileInputRef = useRef(null);

  const readableText = useMemo(() => {
    if (readMode === 'full') return documentText;
    return summary || documentText;
  }, [readMode, summary, documentText]);

  function stopReading() {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsReading(false);
  }

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  function startReading() {
    if (!readableText?.trim()) return;
    if (!('speechSynthesis' in window)) {
      setError('Read-aloud is not supported in this browser.');
      return;
    }

    stopReading();

    const utterance = new SpeechSynthesisUtterance(readableText);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setIsReading(false);
    utterance.onerror = () => {
      setIsReading(false);
      setError('Unable to read aloud on this browser/device.');
    };

    utteranceRef.current = utterance;
    setIsReading(true);
    window.speechSynthesis.speak(utterance);
  }

  function appendFiles(selectedFiles) {
    if (!selectedFiles?.length) return;
    setFiles(prev => [...prev, ...selectedFiles]);
    setError('');
  }

  function handleInputChange(e) {
    appendFiles(Array.from(e.target.files || []));
    e.target.value = '';
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragActive(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragActive(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragActive(false);
    appendFiles(Array.from(e.dataTransfer?.files || []));
  }

  function removeFile(removeIndex) {
    setFiles(prev => prev.filter((_, idx) => idx !== removeIndex));
  }

  async function handleExtractText() {
    if (!files.length) return;

    setError('');
    setSummary('');
    setStatus('Reading documents...');
    setLoadingText(true);

    try {
      const texts = [];
      for (const file of files) {
        const text = await extractTextFromFile(file, setStatus);
        texts.push(text);
      }
      const combined = texts.join('\n\n---\n\n');
      setDocumentText(combined);
      setStatus(`Ready. Extracted ${combined.length.toLocaleString()} characters.`);
    } catch (err) {
      setError(err.message || 'Failed to extract text from documents.');
    } finally {
      setLoadingText(false);
    }
  }

  async function handleSummarize() {
    if (!documentText) return;

    setError('');
    setLoadingSummary(true);

    try {
      const result = await generateSummary(documentText, setStatus);
      setSummary(result);
      setReadMode('summary');
      setStatus('Summary ready. You can now read it aloud.');
    } catch (err) {
      setError(err.message || 'Failed to summarize document.');
    } finally {
      setLoadingSummary(false);
    }
  }

  return (
    <div className="reader-module">
      <div className="reader-upload">
        <label className="reader-upload__label">
          <UploadCloud size={16} /> Upload docs for reading/summarizing
        </label>

        <div
          className={`reader-dropzone${isDragActive ? ' reader-dropzone--active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <UploadCloud size={18} />
          <p>Drag & drop files here, or click to browse</p>
          <span>PDF, DOCX, PPTX, TXT, MD, CSV</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleInputChange}
          accept=".pdf,.docx,.pptx,.txt,.md,.csv"
          className="reader-file-input-hidden"
        />

        {files.length > 0 && (
          <div className="reader-file-list">
            <p className="reader-files">{files.length} file(s) selected</p>
            <div className="reader-file-chips">
              {files.map((file, i) => (
                <button key={`${file.name}-${i}`} type="button" className="reader-file-chip" onClick={() => removeFile(i)} title="Remove file">
                  {file.name} ×
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="reader-actions">
          <button className="reader-btn" onClick={handleExtractText} disabled={loadingText || !files.length}>
            <FileText size={15} /> {loadingText ? 'Extracting...' : 'Extract Text'}
          </button>
          <button className="reader-btn reader-btn--primary" onClick={handleSummarize} disabled={loadingSummary || !documentText}>
            <Sparkles size={15} /> {loadingSummary ? 'Summarizing...' : 'Summarize'}
          </button>
        </div>

        {status && <p className="reader-status">{status}</p>}
        {error && <p className="reader-error">{error}</p>}
      </div>

      {(documentText || summary) && (
        <>
          <div className="reader-toggle">
            <button
              className={`reader-toggle__btn${readMode === 'summary' ? ' active' : ''}`}
              onClick={() => setReadMode('summary')}
              disabled={!summary}
            >
              Read Summary
            </button>
            <button
              className={`reader-toggle__btn${readMode === 'full' ? ' active' : ''}`}
              onClick={() => setReadMode('full')}
              disabled={!documentText}
            >
              Read Full Doc
            </button>
          </div>

          <div className="reader-speech-actions">
            <button className="reader-btn reader-btn--speech" onClick={startReading} disabled={!readableText || isReading}>
              <Volume2 size={15} /> {isReading ? 'Reading...' : 'Read Aloud'}
            </button>
            <button className="reader-btn reader-btn--stop" onClick={stopReading} disabled={!isReading}>
              <VolumeX size={15} /> Stop
            </button>
          </div>

          <div className="reader-output">
            <h3>{readMode === 'summary' ? 'Summary Output' : 'Full Document Text'}</h3>
            <pre>{readableText}</pre>
          </div>
        </>
      )}
    </div>
  );
}
