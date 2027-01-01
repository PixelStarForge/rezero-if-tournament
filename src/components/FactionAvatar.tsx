import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Faction } from '../types';
import { FactionCrest } from './FactionCrest';

interface FactionAvatarProps {
  faction: Faction;
  size?: number;
  className?: string;
}

/**
 * Shows a framed faction portrait when bannerUrl is present,
 * otherwise falls back seamlessly to the faction's monoline SVG crest.
 */
export function FactionAvatar({ faction, size = 34, className = '' }: FactionAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (faction.bannerUrl && !failed) {
    const style = {
      width: `${size}px`,
      height: `${size}px`,
      '--avatar-accent': faction.accent,
    } as CSSProperties;

    return (
      <span className={`faction-avatar ${className}`.trim()} style={style}>
        <img
          src={faction.bannerUrl}
          alt={`${faction.name} lead portrait`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={`faction-avatar-fallback ${className}`.trim()}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <FactionCrest crest={faction.crest} size={Math.max(16, Math.round(size * 0.64))} color={faction.accent} />
    </span>
  );
}
