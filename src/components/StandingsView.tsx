import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Faction, MatchRecord, StandingRow } from '../types';
import { buildHeadToHeadMatrix, toRomanNumeral } from '../lib/tournament';
import { FactionCrest } from './FactionCrest';

interface StandingsTableProps {
  standings: StandingRow[];
  factionsById: Map<string, Faction>;
  compact?: boolean;
  onInspectFaction: (factionId: string) => void;
}

export function StandingsTable({
  standings,
  factionsById,
  compact = false,
  onInspectFaction,
}: StandingsTableProps) {
  return (
    <div className="table-scroll">
      <table className={`ledger-table ${compact ? 'ledger-table--compact' : ''}`}>
        <thead>
          <tr>
            <th>#</th>
            <th>Faction</th>
            <th className="num">Pld</th>
            <th className="num">W</th>
            <th className="num">L</th>
            <th className="num">Pts</th>
            {!compact && (
              <>
                <th className="num">Max</th>
                <th className="num">Win %</th>
                <th>Streak</th>
                <th>Last 5</th>
                <th className="num">Left</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {standings.map((row) => {
            const faction = factionsById.get(row.factionId);
            const isTop = row.played > 0 && row.rank === 1;
            return (
              <tr key={row.factionId}>
                <td className={`rank-cell ${isTop ? 'is-top' : ''}`}>
                  {row.isTiedRank ? `T${row.rank}` : row.rank}
                </td>
                <td>
                  <div className="faction-cell">
                    {faction && (
                      <FactionCrest
                        crest={faction.crest}
                        size={20}
                        color={faction.accent}
                      />
                    )}
                    <button
                      type="button"
                      className="faction-link-btn"
                      onClick={() => onInspectFaction(row.factionId)}
                    >
                      <span className="faction-name-txt">
                        {row.name}
                        {!compact && row.contention === 'clinched' && (
                          <span className="contention-tag contention-tag--clinched">Clinched</span>
                        )}
                        {!compact && row.contention === 'eliminated' && (
                          <span className="contention-tag contention-tag--eliminated">Out</span>
                        )}
                      </span>
                      <span className="faction-route-txt">
                        {row.routeTitle}
                        {row.tiebreakNote && !compact ? (
                          <span className="tiebreak-pill">({row.tiebreakNote})</span>
                        ) : null}
                      </span>
                    </button>
                  </div>
                </td>
                <td className="num">{row.played}</td>
                <td className="num">{row.wins}</td>
                <td className="num">{row.losses}</td>
                <td className="num">
                  <span className="points-val">{row.points}</span>
                </td>
                {!compact && (
                  <>
                    <td className="num" style={{ color: 'var(--text-secondary)' }}>
                      {row.maxPoints}
                    </td>
                    <td className="num">{row.played > 0 ? `${row.winPct}%` : '—'}</td>
                    <td>
                      {row.streak.type === 'none' ? (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      ) : (
                        <span
                          className={
                            row.streak.type === 'W' ? 'streak-win' : 'streak-loss'
                          }
                        >
                          {row.streak.type}
                          {row.streak.count}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="form-pips" aria-label={`Form: ${row.form.join(', ') || 'none'}`}>
                        {row.form.length === 0 ? (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        ) : (
                          row.form.map((res, idx) => (
                            <span key={idx} className={`pip pip--${res}`}>
                              {res}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="num">{row.remaining}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface StandingsViewProps {
  factions: Faction[];
  factionsById: Map<string, Faction>;
  matches: MatchRecord[];
  standings: StandingRow[];
  onInspectFaction: (factionId: string) => void;
}

export function StandingsView({
  factions,
  factionsById,
  matches,
  standings,
  onInspectFaction,
}: StandingsViewProps) {
  const matrix = useMemo(
    () => buildHeadToHeadMatrix(factions, matches),
    [factions, matches],
  );
  const [selectedCell, setSelectedCell] = useState<{ rowId: string; colId: string } | null>(
    null,
  );

  const selectedDetail = selectedCell
    ? matrix[selectedCell.rowId]?.[selectedCell.colId]
    : null;

  return (
    <div>
      <section className="section">
        <div className="section-header">
          <h1 className="section-title">Standings ledger</h1>
          <p className="section-sub">
            One point per win. Ties break by head-to-head results among tied factions.
          </p>
        </div>

        <StandingsTable
          standings={standings}
          factionsById={factionsById}
          onInspectFaction={onInspectFaction}
        />
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Head-to-head matrix</h2>
          <p className="section-sub">
            Read across a row: W means the row faction defeated the column faction.
          </p>
        </div>

        <div className="matrix-wrap">
          <table className="matrix-table">
            <thead>
              <tr>
                <th className="row-head">Faction</th>
                {factions.map((col) => (
                  <th key={col.id} title={col.name}>
                    {col.name.slice(0, 4)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {factions.map((row) => (
                <tr key={row.id}>
                  <th className="row-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <FactionCrest crest={row.crest} size={15} color={row.accent} />
                      {row.name}
                    </span>
                  </th>
                  {factions.map((col) => {
                    const cell = matrix[row.id][col.id];
                    const isSelected =
                      selectedCell?.rowId === row.id && selectedCell?.colId === col.id;
                    return (
                      <td key={col.id}>
                        <button
                          type="button"
                          disabled={cell.status === 'self'}
                          className={`matrix-cell-btn is-${cell.status} ${isSelected ? 'is-selected' : ''}`}
                          onClick={() =>
                            setSelectedCell({ rowId: row.id, colId: col.id })
                          }
                          aria-label={`${row.name} vs ${col.name}: ${cell.status}`}
                        >
                          {cell.status === 'self'
                            ? '—'
                            : cell.status === 'win'
                              ? 'W'
                              : cell.status === 'loss'
                                ? 'L'
                                : '·'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedDetail && selectedDetail.status !== 'self' && (
          <div className="matrix-detail" aria-live="polite">
            <div>
              <strong>{factionsById.get(selectedDetail.rowId)?.name}</strong> vs{' '}
              <strong>{factionsById.get(selectedDetail.colId)?.name}</strong>:{' '}
              {selectedDetail.match ? (
                <>
                  <span>
                    Round {toRomanNumeral(selectedDetail.match.round)} — Winner:{' '}
                    <strong style={{ color: 'var(--win-color)' }}>
                      {factionsById.get(selectedDetail.match.winner)?.name}
                    </strong>
                  </span>
                  {selectedDetail.match.note && (
                    <span style={{ color: 'var(--text-muted)' }}>
                      {' '}
                      ({selectedDetail.match.note})
                    </span>
                  )}
                  {typeof selectedDetail.match.votesA === 'number' &&
                    typeof selectedDetail.match.votesB === 'number' &&
                    selectedDetail.match.votesA + selectedDetail.match.votesB > 0 && (() => {
                      const fA = factionsById.get(selectedDetail.match.a);
                      const fB = factionsById.get(selectedDetail.match.b);
                      const totalVotes = selectedDetail.match.votesA + selectedDetail.match.votesB;
                      const pctA = Math.round((selectedDetail.match.votesA / totalVotes) * 100);
                      const pctB = 100 - pctA;
                      return (
                        <div className="vote-bar-wrap">
                          <div className="vote-bar">
                            <div
                              className="vote-bar-seg"
                              style={{ width: `${pctA}%`, background: fA?.accent ?? 'var(--win-color)' }}
                            />
                            <div
                              className="vote-bar-seg"
                              style={{ width: `${pctB}%`, background: fB?.accent ?? 'var(--loss-color)' }}
                            />
                          </div>
                          <div className="vote-bar-labels tabular">
                            <span>{fA?.name}: {selectedDetail.match.votesA} ({pctA}%)</span>
                            <span>{fB?.name}: {selectedDetail.match.votesB} ({pctB}%)</span>
                          </div>
                        </div>
                      );
                    })()}
                </>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>Not played yet.</span>
              )}
            </div>
            {selectedDetail.match?.redditUrl && (
              <a
                href={selectedDetail.match.redditUrl}
                target="_blank"
                rel="noreferrer"
                className="btn"
              >
                Reddit thread <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
