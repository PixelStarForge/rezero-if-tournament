import { useEffect, useRef, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import type { Faction, Pairing } from '../types';
import { FactionCrest } from './FactionCrest';

interface DrawRandomizerProps {
  remainingPairings: Pairing[];
  factionsById: Map<string, Faction>;
  previewPair: Pairing | null;
  hasActiveRound: boolean;
  isComplete: boolean;
  onSelectPreview: (pair: Pairing | null) => void;
}

export function DrawRandomizer({
  remainingPairings,
  factionsById,
  previewPair,
  hasActiveRound,
  isComplete,
  onSelectPreview,
}: DrawRandomizerProps) {
  const [spinning, setSpinning] = useState(false);
  const [displayPair, setDisplayPair] = useState<Pairing | null>(previewPair);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDisplayPair(previewPair);
  }, [previewPair]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const canSpin = remainingPairings.length > 0 && !spinning;

  const handleSpin = () => {
    if (!canSpin) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finalPick =
      remainingPairings[Math.floor(Math.random() * remainingPairings.length)];

    if (prefersReduced || remainingPairings.length === 1) {
      setDisplayPair(finalPick);
      onSelectPreview(finalPick);
      return;
    }

    setSpinning(true);
    let step = 0;
    const totalSteps = 14;

    const tick = () => {
      step += 1;
      if (step >= totalSteps) {
        setDisplayPair(finalPick);
        onSelectPreview(finalPick);
        setSpinning(false);
        return;
      }
      const randPair =
        remainingPairings[Math.floor(Math.random() * remainingPairings.length)];
      setDisplayPair(randPair);
      const delay = 45 + step * step * 1.9;
      timerRef.current = window.setTimeout(tick, delay);
    };

    tick();
  };

  const fA = displayPair ? factionsById.get(displayPair.a) : undefined;
  const fB = displayPair ? factionsById.get(displayPair.b) : undefined;

  return (
    <aside className="draw-panel" aria-label="Random matchup preview">
      <div>
        <h2 className="draw-title">Matchup randomizer</h2>
        <p className="draw-desc">
          {isComplete
            ? 'All 36 round-robin pairings have been completed.'
            : `${remainingPairings.length} unplayed ${remainingPairings.length === 1 ? 'pairing remains' : 'pairings remain'}. Spin to preview any upcoming matchup without duplicates.`}
        </p>
      </div>

      <div className="draw-reel" aria-live="polite">
        {fA && fB ? (
          <>
            <div className="draw-slot">
              <FactionCrest crest={fA.crest} size={22} color={fA.accent} />
              <span className="draw-slot-name" style={{ color: fA.accent }}>
                {fA.name}
              </span>
              <span className="draw-slot-route">{fA.routeTitle}</span>
            </div>
            <span className="draw-vs">vs</span>
            <div className="draw-slot">
              <FactionCrest crest={fB.crest} size={22} color={fB.accent} />
              <span className="draw-slot-name" style={{ color: fB.accent }}>
                {fB.name}
              </span>
              <span className="draw-slot-route">{fB.routeTitle}</span>
            </div>
          </>
        ) : (
          <span
            style={{
              gridColumn: '1 / -1',
              color: 'var(--text-muted)',
              fontSize: '0.88rem',
            }}
          >
            {isComplete
              ? 'Tournament finished'
              : 'Press spin to draw an unplayed pair'}
          </span>
        )}
      </div>

      <div className="draw-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canSpin}
          onClick={handleSpin}
        >
          <Dices size={16} />
          {spinning ? 'Drawing...' : 'Spin random pair'}
        </button>

        {previewPair && (
          <button
            type="button"
            className="btn"
            onClick={() => onSelectPreview(null)}
            disabled={spinning}
          >
            <RotateCcw size={15} />
            Clear preview
          </button>
        )}
      </div>

      <p className="draw-note">
        {hasActiveRound
          ? 'Previewing does not alter the active official round above.'
          : 'This spinner is a preview only. Official rounds and winners are committed by the tournament host.'}
      </p>
    </aside>
  );
}
