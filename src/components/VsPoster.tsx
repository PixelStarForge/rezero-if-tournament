import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Check, Download, ExternalLink, Link2 } from 'lucide-react';
import type { CurrentRound, Faction, StandingRow } from '../types';
import { findSharedFighters, toRomanNumeral } from '../lib/tournament';
import { downloadVsPosterPng } from '../lib/posterExport';
import { buildHashRoute } from '../lib/hashRoute';
import { FactionAvatar } from './FactionAvatar';
import { FactionCrest } from './FactionCrest';

interface VsPosterProps {
  roundInfo: CurrentRound;
  totalMatches: number;
  factionA: Faction;
  factionB: Faction;
  standingA?: StandingRow;
  standingB?: StandingRow;
  isPreview?: boolean;
  onInspectFaction: (factionId: string) => void;
}

export function VsPoster({
  roundInfo,
  totalMatches,
  factionA,
  factionB,
  standingA,
  standingB,
  isPreview = false,
  onInspectFaction,
}: VsPosterProps) {
  const [copied, setCopied] = useState(false);

  const shared = findSharedFighters(factionA, factionB);

  const wingStyleA = {
    '--wing-accent': factionA.accent,
    '--wing-tint': factionA.accentSoft,
  } as CSSProperties;

  const wingStyleB = {
    '--wing-accent': factionB.accent,
    '--wing-tint': factionB.accentSoft,
  } as CSSProperties;

  const handleDownload = () => {
    void downloadVsPosterPng({
      roundInfo,
      totalMatches,
      factionA,
      factionB,
      standingA,
      standingB,
      isPreview,
    });
  };

  const handleCopyLink = async () => {
    const hash = buildHashRoute({
      tab: 'overview',
      vsPair: { a: factionA.id, b: factionB.id },
    });
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some non-HTTPS contexts; ignore silently.
    }
  };

  return (
    <section className="vs-poster" aria-label={`Matchup: ${factionA.name} vs ${factionB.name}`}>
      <h1 className="sr-only">
        {factionA.name} versus {factionB.name} — Round {roundInfo.round}
      </h1>
      <div className="vs-poster-top">
        <span className="vs-poster-round tabular">
          {isPreview
            ? `Preview draw — Round ${toRomanNumeral(roundInfo.round)}`
            : `Round ${toRomanNumeral(roundInfo.round)} (${roundInfo.round} of ${totalMatches})`}
        </span>
        <span>
          {isPreview
            ? 'Not recorded yet — official rounds are committed from the repository'
            : roundInfo.note || 'One point to the winner'}
        </span>
      </div>

      <div className="vs-poster-body">
        <div className="vs-wing" style={wingStyleA}>
          <FactionCrest crest={factionA.crest} size={210} color={factionA.accent} className="vs-watermark" />
          <div className="vs-faction-header">
            <div className="vs-crest-row">
              <FactionAvatar faction={factionA} size={factionA.bannerUrl ? 62 : 30} className={factionA.bannerUrl ? 'vs-portrait' : ''} />
              <span className="vs-route">{factionA.routeTitle}</span>
            </div>
            <h2 className="vs-name">
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: 0, font: 'inherit', color: 'inherit' }}
                onClick={() => onInspectFaction(factionA.id)}
              >
                {factionA.name}
              </button>
            </h2>
          </div>

          <ul className="vs-roster">
            {factionA.members.map((m) => (
              <li key={m.name}>{m.name}</li>
            ))}
          </ul>

          <div className="vs-record tabular">
            <strong>
              {standingA ? `${standingA.wins}W–${standingA.losses}L` : '0W–0L'}
            </strong>{' '}
            with <strong>{standingA ? `${standingA.points} pts` : '0 pts'}</strong>
            {standingA && standingA.played > 0 ? ` (Rank #${standingA.rank})` : ''}
          </div>
        </div>

        <div className="vs-divider">
          <span className="vs-emblem">vs</span>
        </div>

        <div className="vs-wing vs-wing--right" style={wingStyleB}>
          <FactionCrest crest={factionB.crest} size={210} color={factionB.accent} className="vs-watermark" />
          <div className="vs-faction-header">
            <div className="vs-crest-row">
              <FactionAvatar faction={factionB} size={factionB.bannerUrl ? 62 : 30} className={factionB.bannerUrl ? 'vs-portrait' : ''} />
              <span className="vs-route">{factionB.routeTitle}</span>
            </div>
            <h2 className="vs-name">
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: 0, font: 'inherit', color: 'inherit' }}
                onClick={() => onInspectFaction(factionB.id)}
              >
                {factionB.name}
              </button>
            </h2>
          </div>

          <ul className="vs-roster">
            {factionB.members.map((m) => (
              <li key={m.name}>{m.name}</li>
            ))}
          </ul>

          <div className="vs-record tabular">
            <strong>
              {standingB ? `${standingB.wins}W–${standingB.losses}L` : '0W–0L'}
            </strong>{' '}
            with <strong>{standingB ? `${standingB.points} pts` : '0 pts'}</strong>
            {standingB && standingB.played > 0 ? ` (Rank #${standingB.rank})` : ''}
          </div>
        </div>
      </div>

      <div className="vs-poster-foot">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span>
            {factionA.members.length} fighters vs {factionB.members.length} fighters
          </span>
          {shared.sharedAllies.length > 0 && (
            <span className="vs-mirror">
              Mirror fighters: {shared.sharedAllies.join(', ')}
            </span>
          )}
        </div>

        <div className="vs-actions">
          <button type="button" className="btn btn-sm" onClick={handleCopyLink}>
            {copied ? <Check size={13} /> : <Link2 size={13} />}
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleDownload}>
            <Download size={13} />
            Poster PNG
          </button>
          {roundInfo.redditUrl && (
            <a href={roundInfo.redditUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
              Reddit thread <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
