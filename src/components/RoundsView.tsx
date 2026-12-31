import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { CurrentRound, Faction, MatchRecord, Pairing } from '../types';
import { canonicalPairKey, generateAllPairings, toRomanNumeral } from '../lib/tournament';
import { FactionCrest } from './FactionCrest';

interface RoundsViewProps {
  factions: Faction[];
  factionsById: Map<string, Faction>;
  matches: MatchRecord[];
  currentRound: CurrentRound | null;
  highlightRound?: number;
}

export function RoundsView({
  factions,
  factionsById,
  matches,
  currentRound,
  highlightRound,
}: RoundsViewProps) {
  const [filterFaction, setFilterFaction] = useState<string>('all');

  const playedMatches = useMemo(() => {
    const sorted = [...matches].sort((x, y) => y.round - x.round);
    if (filterFaction === 'all') return sorted;
    return sorted.filter((m) => m.a === filterFaction || m.b === filterFaction);
  }, [matches, filterFaction]);

  const unplayedPairings = useMemo<Pairing[]>(() => {
    const playedKeys = new Set(matches.map((m) => canonicalPairKey(m.a, m.b)));
    return generateAllPairings(factions)
      .filter((p) => !playedKeys.has(p.key))
      .filter(
        (p) =>
          filterFaction === 'all' || p.a === filterFaction || p.b === filterFaction,
      );
  }, [factions, matches, filterFaction]);

  const activeKey = currentRound
    ? canonicalPairKey(currentRound.a, currentRound.b)
    : null;

  return (
    <div>
      <section className="section">
        <div className="section-header">
          <h1 className="section-title">Rounds archive</h1>
          <p className="section-sub">
            {matches.length} completed, {unplayedPairings.length} remaining
            {filterFaction !== 'all' ? ` for ${factionsById.get(filterFaction)?.name}` : ''}.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="round-faction-filter" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Filter by faction
          </label>
          <select
            id="round-faction-filter"
            className="filter-select"
            value={filterFaction}
            onChange={(e) => setFilterFaction(e.target.value)}
          >
            <option value="all">All 9 factions</option>
            {factions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.routeTitle})
              </option>
            ))}
          </select>
        </div>

        {playedMatches.length === 0 ? (
          <div className="empty-state">
            No completed matches recorded yet. Use the local tournament script to draw and
            record the first round, then commit and push to update this archive.
          </div>
        ) : (
          <div className="rounds-list">
            {playedMatches.map((m) => {
              const fA = factionsById.get(m.a);
              const fB = factionsById.get(m.b);
              if (!fA || !fB) return null;
              const aWon = m.winner === m.a;
              const hasVotes =
                typeof m.votesA === 'number' && typeof m.votesB === 'number';
              return (
                <article
                  key={m.round}
                  id={`round-${m.round}`}
                  className={`round-row ${highlightRound === m.round ? 'is-highlighted' : ''}`}
                >
                  <div className="round-num tabular">Round {toRomanNumeral(m.round)}</div>
                  <div>
                    <div className="round-matchup">
                      <span className={`round-side ${aWon ? 'is-winner' : ''}`}>
                        <FactionCrest crest={fA.crest} size={16} color={fA.accent} />
                        {fA.name}
                        {hasVotes && (
                          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                            ({m.votesA})
                          </span>
                        )}
                        {aWon && <span className="round-winner-tag">Winner</span>}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>vs</span>
                      <span className={`round-side ${!aWon ? 'is-winner' : ''}`}>
                        <FactionCrest crest={fB.crest} size={16} color={fB.accent} />
                        {fB.name}
                        {hasVotes && (
                          <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                            ({m.votesB})
                          </span>
                        )}
                        {!aWon && <span className="round-winner-tag">Winner</span>}
                      </span>
                    </div>
                    {m.note && (
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {m.note}
                      </p>
                    )}
                    {hasVotes && m.votesA! + m.votesB! > 0 && (() => {
                      const totalVotes = m.votesA! + m.votesB!;
                      const pctA = Math.round((m.votesA! / totalVotes) * 100);
                      const pctB = 100 - pctA;
                      return (
                        <div className="vote-bar-wrap">
                          <div className="vote-bar">
                            <div className="vote-bar-seg" style={{ width: `${pctA}%`, background: fA.accent }} />
                            <div className="vote-bar-seg" style={{ width: `${pctB}%`, background: fB.accent }} />
                          </div>
                          <div className="vote-bar-labels tabular">
                            <span>{fA.name}: {pctA}%</span>
                            <span>{fB.name}: {pctB}%</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="round-meta">
                    {m.date && <span className="tabular">{m.date}</span>}
                    {m.redditUrl && (
                      <a
                        href={m.redditUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'underline' }}
                      >
                        Thread <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Remaining pairings</h2>
          <p className="section-sub">
            Each pair below can still be drawn once.
          </p>
        </div>

        {unplayedPairings.length === 0 ? (
          <div className="empty-state">Every scheduled pairing has been played.</div>
        ) : (
          <div className="fixtures-grid">
            {unplayedPairings.map((p) => {
              const fA = factionsById.get(p.a);
              const fB = factionsById.get(p.b);
              if (!fA || !fB) return null;
              const isActive = p.key === activeKey;
              return (
                <div
                  key={p.key}
                  className={`fixture-item ${isActive ? 'is-active' : ''}`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <FactionCrest crest={fA.crest} size={14} color={fA.accent} />
                    {fA.name}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    {isActive ? 'Active' : 'vs'}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    {fB.name}
                    <FactionCrest crest={fB.crest} size={14} color={fB.accent} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
