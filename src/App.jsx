import { useState } from 'react';
import { Zap, BookOpen, AlertCircle } from 'lucide-react';
import UploadZone from './components/UploadZone';
import FlashcardDeck from './components/FlashcardDeck';
import ReaderModule from './components/ReaderModule';
import { extractTextFromFile } from './utils/extractText';
import { generateFlashcards } from './utils/generateFlashcards';
import './App.css';

const STAGES = { UPLOAD: 'upload', LOADING: 'loading', CARDS: 'cards' };
const MODULES = { FLASHCARDS: 'flashcards', READER: 'reader' };

export default function App() {
  const [stage, setStage] = useState(STAGES.UPLOAD);
  const [module, setModule] = useState(MODULES.FLASHCARDS);
  const [cards, setCards] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function handleGenerate(files, count) {
    setStage(STAGES.LOADING);
    setError('');
    setStatus('Starting…');
    try {
      // Extract text from all uploaded files
      const texts = [];
      for (const file of files) {
        const text = await extractTextFromFile(file, setStatus);
        texts.push(text);
      }
      const combinedText = texts.join('\n\n---\n\n');

      // Generate flashcards via Gemini
      setStatus('Sending to Gemini AI…');
      const result = await generateFlashcards(combinedText, count, setStatus);

      setCards(result);
      setStage(STAGES.CARDS);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setStage(STAGES.UPLOAD);
    }
  }

  function handleReset() {
    setStage(STAGES.UPLOAD);
    setCards([]);
    setError('');
    setStatus('');
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-logo">
          <Zap size={22} className="app-logo__icon" />
          <span className="app-logo__text">FlashCard</span>
        </div>
        <div className="app-mode-switch">
          <button
            className={`app-mode-btn${module === MODULES.FLASHCARDS ? ' app-mode-btn--active' : ''}`}
            onClick={() => { setModule(MODULES.FLASHCARDS); setStage(STAGES.UPLOAD); }}
          >
            Flashcards
          </button>
          <button
            className={`app-mode-btn${module === MODULES.READER ? ' app-mode-btn--active' : ''}`}
            onClick={() => { setModule(MODULES.READER); setStage(STAGES.UPLOAD); }}
          >
            Summarize + Read
          </button>
        </div>
        {stage === STAGES.CARDS && (
          <span className="app-chip">
            <BookOpen size={14} /> {cards.length} cards ready
          </span>
        )}
      </header>

      <main className="app-main">
        {/* Upload stage */}
        {stage === STAGES.UPLOAD && module === MODULES.FLASHCARDS && (
          <>
            <div className="app-hero">
              <h1 className="app-title">Turn any document into<br /><span className="gradient-text">study flashcards</span></h1>
              <p className="app-sub">Upload a PDF, DOCX, PPTX, or TXT — Gemini AI extracts the key concepts and builds a deck for you.</p>
            </div>
            {error && (
              <div className="error-banner">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            <UploadZone onGenerate={handleGenerate} loading={false} />
          </>
        )}

        {stage === STAGES.UPLOAD && module === MODULES.READER && (
          <>
            <div className="app-hero">
              <h1 className="app-title">Summarize any document<br /><span className="gradient-text">and read it aloud</span></h1>
              <p className="app-sub">Upload files, extract full text, generate a concise summary, and use Text-to-Speech to listen while you learn.</p>
            </div>
            <ReaderModule />
          </>
        )}

        {/* Loading stage */}
        {stage === STAGES.LOADING && module === MODULES.FLASHCARDS && (
          <div className="loading-screen">
            <div className="loading-orb" />
            <h2 className="loading-title">Building your flashcards…</h2>
            <p className="loading-status">{status}</p>
            <p className="loading-note">This takes 10–20 seconds</p>
          </div>
        )}

        {/* Cards stage */}
        {stage === STAGES.CARDS && module === MODULES.FLASHCARDS && (
          <FlashcardDeck cards={cards} onReset={handleReset} />
        )}
      </main>

      <footer className="app-footer">
        Powered by Gemini 3.0 Flash · FlashCard AI
      </footer>
    </div>
  );
}
