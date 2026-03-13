import { useState, useEffect, useCallback } from 'react';
import {
  Shuffle, RotateCcw, LayoutGrid, LayoutList, RefreshCw,
  ThumbsUp, ThumbsDown, Trophy, Youtube, Search,
} from 'lucide-react';

/* Build a concise search query from a question string */
function toSearchQuery(text) {
  return encodeURIComponent(
    text.replace(/[?!]+$/g, '').replace(/^(what|how|why|when|where|who|which|define|explain)\s+/i, '').trim().slice(0, 80)
  );
}
import FlashCard from './FlashCard';
import './FlashcardDeck.css';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function FlashcardDeck({ cards, onReset }) {
  const [deck, setDeck]           = useState(cards);
  const [index, setIndex]         = useState(0);
  const [gridView, setGridView]   = useState(false);
  const [flippedSet, setFlippedSet] = useState(new Set());

  // Swipe mechanic state
  const [revealMode, setRevealMode]   = useState(false);
  const [swipeDir, setSwipeDir]       = useState(null);
  const [score, setScore]             = useState({ known: 0, unknown: 0 });
  const [unknownCards, setUnknownCards] = useState([]);   // cards the user left-swiped
  const [completed, setCompleted]     = useState(false);

  useEffect(() => {
    setDeck(cards);
    setIndex(0);
    setFlippedSet(new Set());
    setRevealMode(false);
    setSwipeDir(null);
    setScore({ known: 0, unknown: 0 });
    setUnknownCards([]);
    setCompleted(false);
  }, [cards]);

  /* ── Swipe handlers ── */
  function handleSwipeRight() {
    // User knows the answer — fly card right, no answer reveal
    setScore(s => ({ ...s, known: s.known + 1 }));
    setRevealMode(false);
    setSwipeDir('right');
  }

  function handleSwipeLeft() {
    // User doesn't know — flip card to show answer, wait for "continue" click
    setScore(s => ({ ...s, unknown: s.unknown + 1 }));
    setUnknownCards(prev => [...prev, deck[index]]);
    setRevealMode(true);
  }

  function handleContinue() {
    // After reading the answer, fly card out to the left
    setSwipeDir('left');
  }

  function handleSwipeAnimEnd() {
    // Fly-out animation finished → advance
    const next = index + 1;
    setSwipeDir(null);
    setRevealMode(false);
    if (next >= deck.length) {
      setCompleted(true);
    } else {
      setIndex(next);
    }
  }

  /* ── Keyboard shortcuts ── */
  const triggerSwipeRight = useCallback(() => {
    if (!revealMode && !swipeDir && !gridView && !completed) handleSwipeRight();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealMode, swipeDir, gridView, completed, index]);

  const triggerSwipeLeft = useCallback(() => {
    if (!revealMode && !swipeDir && !gridView && !completed) handleSwipeLeft();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealMode, swipeDir, gridView, completed, index]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'ArrowRight') triggerSwipeRight();
      if (e.key === 'ArrowLeft')  triggerSwipeLeft();
      if ((e.key === 'Enter' || e.key === ' ') && revealMode) handleContinue();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerSwipeRight, triggerSwipeLeft, revealMode]);

  /* ── Deck controls ── */
  function handleShuffle() {
    setDeck(shuffle(deck));
    setIndex(0);
    setFlippedSet(new Set());
    setRevealMode(false);
    setSwipeDir(null);
    setScore({ known: 0, unknown: 0 });
    setUnknownCards([]);
    setCompleted(false);
  }

  function handleResetOrder() {
    setDeck(cards);
    setIndex(0);
    setFlippedSet(new Set());
    setRevealMode(false);
    setSwipeDir(null);
    setScore({ known: 0, unknown: 0 });
    setUnknownCards([]);
    setCompleted(false);
  }

  function toggleGridFlip(i) {
    setFlippedSet(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  const progress = ((index + 1) / deck.length) * 100;
  const totalAnswered = score.known + score.unknown;

  return (
    <div className="deck-wrapper">
      {/* ── Toolbar ── */}
      <div className="deck-toolbar">
        <span className="deck-count">{deck.length} cards</span>
        <div className="deck-actions">
          <button className="deck-btn" onClick={handleShuffle} title="Shuffle">
            <Shuffle size={16} /> Shuffle
          </button>
          <button className="deck-btn" onClick={handleResetOrder} title="Reset order">
            <RotateCcw size={16} /> Reset
          </button>
          <button
            className={`deck-btn${gridView ? ' deck-btn--active' : ''}`}
            onClick={() => setGridView(v => !v)}
            title="Toggle view"
          >
            {gridView ? <LayoutList size={16} /> : <LayoutGrid size={16} />}
            {gridView ? 'Deck' : 'Grid'}
          </button>
          <button className="deck-btn deck-btn--new" onClick={onReset} title="Upload new files">
            <RefreshCw size={16} /> New
          </button>
        </div>
      </div>

      {/* ──── DECK VIEW ──── */}
      {!gridView && !completed && (
        <>
          {/* Progress bar */}
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          {/* Card */}
          <FlashCard
            key={index}
            front={deck[index].front}
            back={deck[index].back}
            index={index}
            total={deck.length}
            forceFlipped={revealMode}
            swipeDirection={swipeDir}
            onSwipeRight={handleSwipeRight}
            onSwipeLeft={handleSwipeLeft}
            onSwipeAnimationEnd={handleSwipeAnimEnd}
          />

          {/* ── Swipe action buttons (hidden during fly-out / reveal) ── */}
          {!revealMode && !swipeDir && (
            <div className="swipe-actions">
              <button
                className="swipe-btn swipe-btn--left"
                onClick={handleSwipeLeft}
                title="Don't know — show answer"
              >
                <ThumbsDown size={18} /> Don't Know
              </button>
              <span className="swipe-actions-hint">← swipe or use buttons →</span>
              <button
                className="swipe-btn swipe-btn--right"
                onClick={handleSwipeRight}
                title="I know the answer"
              >
                <ThumbsUp size={18} /> Know It
              </button>
            </div>
          )}

          {/* ── Reveal banner (after left swipe) ── */}
          {revealMode && (
            <div className="reveal-banner">
              <p className="reveal-subtitle">Take a look at the answer above 👆</p>
              <button className="continue-btn" onClick={handleContinue}>
                Got it, Next →
              </button>
              <p className="reveal-key-hint">or press Enter / Space</p>
            </div>
          )}

          {/* ── Running score ── */}
          {totalAnswered > 0 && (
            <div className="swipe-score">
              <span className="score-known">✓ {score.known} known</span>
              <span className="score-sep">·</span>
              <span className="score-unknown">✗ {score.unknown} reviewing</span>
            </div>
          )}

          <p className="deck-key-hint">← → arrow keys&nbsp;&nbsp;·&nbsp;&nbsp;Enter / Space to continue after reveal</p>
        </>
      )}

      {/* ──── COMPLETED SCREEN ──── */}
      {!gridView && completed && (
        <div className="completion-screen">
          <div className="completion-icon"><Trophy size={54} /></div>
          <h2 className="completion-title">Deck Complete!</h2>
          <p className="completion-sub">You went through all {deck.length} cards</p>

          <div className="completion-stats">
            <div className="cstat cstat--known">
              <span className="cstat-num">{score.known}</span>
              <span className="cstat-label">Knew It</span>
            </div>
            <div className="cstat cstat--unknown">
              <span className="cstat-num">{score.unknown}</span>
              <span className="cstat-label">Reviewing</span>
            </div>
            <div className="cstat cstat-pct">
              <span className="cstat-num">
                {deck.length > 0 ? Math.round((score.known / deck.length) * 100) : 0}%
              </span>
              <span className="cstat-label">Mastery</span>
            </div>
          </div>

          <div className="completion-actions">
            <button className="continue-btn" onClick={handleResetOrder}>
              <RotateCcw size={16} /> Study Again
            </button>
            <button className="continue-btn continue-btn--outline" onClick={onReset}>
              <RefreshCw size={16} /> Upload New Docs
            </button>
          </div>

          {/* ── Resource links for unknown cards ── */}
          {unknownCards.length > 0 && (
            <div className="resources-section">
              <h3 className="resources-title">
                📚 Study Resources for {unknownCards.length} topic{unknownCards.length > 1 ? 's' : ''} to review
              </h3>
              <div className="resources-list">
                {unknownCards.map((card, i) => {
                  const q = toSearchQuery(card.front);
                  return (
                    <div key={i} className="resource-item">
                      <p className="resource-question">{card.front}</p>
                      <div className="resource-links">
                        <a
                          href={`https://www.google.com/search?q=${q}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="resource-link resource-link--google"
                        >
                          <Search size={13} /> Google
                        </a>
                        <a
                          href={`https://www.youtube.com/results?search_query=${q}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="resource-link resource-link--youtube"
                        >
                          <Youtube size={13} /> YouTube
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ──── GRID VIEW ──── */}
      {gridView && (
        <div className="grid-view">
          {deck.map((card, i) => (
            <div
              key={i}
              className={`grid-card${flippedSet.has(i) ? ' grid-card--flipped' : ''}`}
              onClick={() => toggleGridFlip(i)}
            >
              <div className="grid-card__inner">
                <div className="grid-card__face grid-card__front">
                  <span className="grid-label">Q</span>
                  <p>{card.front}</p>
                </div>
                <div className="grid-card__face grid-card__back">
                  <span className="grid-label grid-label--a">A</span>
                  <p>{card.back}</p>
                </div>
              </div>
              <span className="grid-num">{i + 1}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
