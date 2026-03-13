import { useState, useRef } from 'react';
import './FlashCard.css';

const SWIPE_THRESHOLD = 90; // px to register a swipe

/**
 * props:
 *  front, back, index, total
 *  forceFlipped   – parent forces back face visible (answer revealed)
 *  swipeDirection – 'left' | 'right' | null  controlled by parent (fly-out animation)
 *  onSwipeRight   – user dragged/tapped "know it"
 *  onSwipeLeft    – user dragged/tapped "show me"
 *  onSwipeAnimationEnd – fly-out animation finished
 */
export default function FlashCard({
  front, back, index, total,
  forceFlipped,
  swipeDirection,
  onSwipeRight,
  onSwipeLeft,
  onSwipeAnimationEnd,
}) {
  const [flipped, setFlipped] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const sceneRef = useRef(null);
  const startX = useRef(0);
  const moved = useRef(false);

  const isFlipped = forceFlipped || flipped;

  /* ── Pointer handlers ── */
  function onPointerDown(e) {
    if (swipeDirection) return;
    startX.current = e.clientX;
    moved.current = false;
    setDragging(true);
    sceneRef.current?.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging || swipeDirection) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) moved.current = true;
    setDragX(dx);
  }

  function onPointerUp() {
    if (!dragging) return;
    setDragging(false);

    if (!moved.current) {
      // Tap — just flip the card
      if (!forceFlipped) setFlipped(f => !f);
      setDragX(0);
      return;
    }

    if (dragX > SWIPE_THRESHOLD) {
      setDragX(0);
      onSwipeRight?.();
    } else if (dragX < -SWIPE_THRESHOLD) {
      setDragX(0);
      onSwipeLeft?.();
    } else {
      setDragX(0); // snap back
    }
  }

  /* ── Dynamic transform while dragging ── */
  const rotation = (dragX / 320) * 16; // max ~16 deg tilt
  let cardStyle = {};
  if (!swipeDirection) {
    if (dragging) {
      cardStyle = {
        transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
        transition: 'none',
        cursor: 'grabbing',
      };
    } else if (dragX !== 0) {
      cardStyle = { transform: 'translateX(0) rotate(0deg)', transition: 'transform 0.3s ease' };
    }
  }

  /* ── Overlay opacities ── */
  const rightOpacity = Math.min(Math.max(dragX / SWIPE_THRESHOLD, 0), 1);
  const leftOpacity  = Math.min(Math.max(-dragX / SWIPE_THRESHOLD, 0), 1);

  return (
    <div
      className={`fc-scene${swipeDirection ? ` fc-swipe-out-${swipeDirection}` : ''}`}
      ref={sceneRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onAnimationEnd={swipeDirection ? onSwipeAnimationEnd : undefined}
      style={{ touchAction: 'none', userSelect: 'none' }}
    >
      {/* Overlay: KNOW IT */}
      <div className="fc-swipe-label fc-swipe-label--right" style={{ opacity: rightOpacity }}>
        ✓ KNOW IT
      </div>
      {/* Overlay: SHOW ME */}
      <div className="fc-swipe-label fc-swipe-label--left" style={{ opacity: leftOpacity }}>
        ✗ SHOW ME
      </div>

      {/* 3-D flipping card */}
      <div className={`fc-card${isFlipped ? ' fc-card--flipped' : ''}`} style={cardStyle}>
        <div className="fc-face fc-face--front">
          <span className="fc-label">Question</span>
          <p className="fc-text">{front}</p>
          <span className="fc-hint">drag ← don't know &nbsp;·&nbsp; drag → know it</span>
        </div>
        <div className="fc-face fc-face--back">
          <span className="fc-label fc-label--answer">Answer</span>
          <p className="fc-text">{back}</p>
        </div>
      </div>

      {total && <div className="fc-badge">{index + 1} / {total}</div>}
    </div>
  );
}
