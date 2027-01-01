import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import type { Faction, StandingRow } from '../types';
import { searchFactionsByCharacter } from '../lib/tournament';
import { FactionAvatar } from './FactionAvatar';
import { FactionCrest } from './FactionCrest';

interface FactionsViewProps {
  factions: Faction[];
  standingsById: Map<string, StandingRow>;
  selectedFactionId: string;
  onSelectFaction: (factionId: string) => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[()]/g, '').trim();
  const parts = cleaned.split(/\s+/).filter((p) => p !== '/');
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[parts.length - 1][0]}`;
}

export function FactionsView({
  factions,
  standingsById,
  selectedFactionId,
  onSelectFaction,
}: FactionsViewProps) {
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const activeFaction =
    factions.find((f) => f.id === selectedFactionId) ?? factions[0];
  const standing = standingsById.get(activeFaction.id);

  const searchResults = useMemo(
    () => searchFactionsByCharacter(factions, searchQuery),
    [factions, searchQuery],
  );
  const matchingFactionIds = useMemo(
    () => new Set(searchResults.map((r) => r.faction.id)),
    [searchResults],
  );
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const dossierStyle = {
    '--dossier-accent': activeFaction.accent,
  } as CSSProperties;

  return (
    <section className="section">
      <div className="section-header">
        <h1 className="section-title">Factions & rosters</h1>
        <p className="section-sub">
          All nine competing IF timelines, their allies, and artwork source credits.
        </p>
      </div>

      <div className="search-row">
        <div className="search-input-wrap">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            placeholder="Find a character across all 9 IFs (e.g. Beatrice, Elsa)..."
            aria-label="Search characters across all factions"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {searchQuery && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSearchQuery('')}
          >
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {trimmedQuery && (
        <div className="search-matches" aria-live="polite">
          {searchResults.length === 0 ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              No fighters match “{searchQuery}”.
            </span>
          ) : (
            searchResults.map((res) => (
              <button
                key={res.faction.id}
                type="button"
                className="search-match-btn"
                onClick={() => onSelectFaction(res.faction.id)}
              >
                <FactionCrest crest={res.faction.crest} size={14} color={res.faction.accent} />
                <span>
                  {res.faction.name}: {res.matchedMembers.join(', ')}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      <div className="faction-tabs" role="tablist" aria-label="IF factions">
        {factions.map((f) => {
          const isActive = f.id === activeFaction.id;
          const isDimmed = Boolean(trimmedQuery) && !matchingFactionIds.has(f.id);
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`faction-tab ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
              style={{ '--tab-accent': f.accent } as CSSProperties}
              onClick={() => onSelectFaction(f.id)}
            >
              <FactionAvatar faction={f} size={30} />
              <div>
                <div className="faction-tab-name">{f.name}</div>
                <div className="faction-tab-count">
                  {f.members.length} members
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        <div className="dossier-header" style={dossierStyle}>
          <div className="dossier-heading-row">
            {activeFaction.bannerUrl && (
              <FactionAvatar faction={activeFaction} size={88} className="dossier-portrait" />
            )}
            <div className="dossier-title-group">
              <span className="dossier-route">
                {activeFaction.routeTitle} — {activeFaction.origin}
              </span>
              <h2 className="dossier-name">{activeFaction.name}</h2>
              <p className="dossier-summary">{activeFaction.summary}</p>
            </div>
          </div>

          <div className="dossier-stats">
            <div className="dossier-stat">
              <span className="dossier-stat-val">{standing?.points ?? 0}</span>
              <span className="dossier-stat-lbl">Points</span>
            </div>
            <div className="dossier-stat">
              <span className="dossier-stat-val">
                {standing ? `${standing.wins}–${standing.losses}` : '0–0'}
              </span>
              <span className="dossier-stat-lbl">Record</span>
            </div>
            <div className="dossier-stat">
              <span className="dossier-stat-val">{standing?.remaining ?? 8}</span>
              <span className="dossier-stat-lbl">Matches left</span>
            </div>
          </div>
        </div>

        <div className="members-grid">
          {activeFaction.members.map((member) => {
            const key = `${activeFaction.id}::${member.name}`;
            const hasImage = Boolean(member.imageUrl) && !failedImages.has(key);
            const plateStyle = {
              '--plate-accent': activeFaction.accent,
              '--plate-tint': activeFaction.accentSoft,
            } as CSSProperties;

            const isMatch =
              Boolean(trimmedQuery) &&
              (member.name.toLowerCase().includes(trimmedQuery) ||
                (member.role ?? '').toLowerCase().includes(trimmedQuery));

            return (
              <article
                key={member.name}
                className={`member-plate ${isMatch ? 'is-match' : ''}`}
                style={plateStyle}
              >
                <div className={`member-art ${hasImage ? 'member-art--photo' : ''}`}>
                  {hasImage ? (
                    <img
                      src={member.imageUrl}
                      alt={member.name}
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => {
                          const next = new Set(prev);
                          next.add(key);
                          return next;
                        })
                      }
                    />
                  ) : (
                    <>
                      <span className="member-monogram" aria-hidden="true">
                        {getInitials(member.name)}
                      </span>
                      <span className="member-art-hint">Artwork pending</span>
                    </>
                  )}
                </div>

                <div className="member-info">
                  <div className="member-name">{member.name}</div>
                  {member.role && <div className="member-role">{member.role}</div>}
                  <div className="member-source">
                    {member.sourceUrl ? (
                      <a
                        href={member.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}
                      >
                        {member.sourceName || 'Art source'}
                        <ExternalLink size={11} />
                      </a>
                    ) : member.sourceName ? (
                      <span>Source: {member.sourceName}</span>
                    ) : (
                      <span>Add art & source in factions.json</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
