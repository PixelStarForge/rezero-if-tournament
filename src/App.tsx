import { useEffect, useMemo, useState } from 'react';
import factionsData from './data/factions.json';
import tournamentData from './data/tournament.json';
import type { ActiveTab, Faction, Pairing, TournamentState } from './types';
import { canonicalPairKey, getTournamentSummary } from './lib/tournament';
import { buildHashRoute, parseHashRoute } from './lib/hashRoute';
import { VsPoster } from './components/VsPoster';
import { DrawRandomizer } from './components/DrawRandomizer';
import { StandingsTable, StandingsView } from './components/StandingsView';
import { RoundsView } from './components/RoundsView';
import { FactionsView } from './components/FactionsView';

const factions = factionsData as Faction[];
const tournament = tournamentData as TournamentState;

export default function App() {
  const initialRoute = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseHashRoute(window.location.hash)
        : { tab: 'overview' as ActiveTab },
    [],
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.tab);
  const [selectedFactionId, setSelectedFactionId] = useState<string>(
    initialRoute.factionId && factions.some((f) => f.id === initialRoute.factionId)
      ? initialRoute.factionId
      : factions[0].id,
  );
  const [highlightRound, setHighlightRound] = useState<number | undefined>(
    initialRoute.roundNumber,
  );
  const [previewPair, setPreviewPair] = useState<Pairing | null>(() => {
    if (!initialRoute.vsPair) return null;
    const { a, b } = initialRoute.vsPair;
    if (factions.some((f) => f.id === a) && factions.some((f) => f.id === b)) {
      return { key: canonicalPairKey(a, b), a, b };
    }
    return null;
  });

  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseHashRoute(window.location.hash);
      setActiveTab(parsed.tab);
      if (parsed.factionId && factions.some((f) => f.id === parsed.factionId)) {
        setSelectedFactionId(parsed.factionId);
      }
      setHighlightRound(parsed.roundNumber);
      if (
        parsed.vsPair &&
        factions.some((f) => f.id === parsed.vsPair!.a) &&
        factions.some((f) => f.id === parsed.vsPair!.b)
      ) {
        setPreviewPair({
          key: canonicalPairKey(parsed.vsPair.a, parsed.vsPair.b),
          a: parsed.vsPair.a,
          b: parsed.vsPair.b,
        });
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const navigateTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setHighlightRound(undefined);
    window.history.replaceState(
      null,
      '',
      buildHashRoute({
        tab,
        factionId: tab === 'factions' ? selectedFactionId : undefined,
      }),
    );
  };

  const selectFactionWithHash = (factionId: string) => {
    setSelectedFactionId(factionId);
    setActiveTab('factions');
    window.history.replaceState(
      null,
      '',
      buildHashRoute({ tab: 'factions', factionId }),
    );
  };

  const selectPreviewWithHash = (pair: Pairing | null) => {
    setPreviewPair(pair);
    window.history.replaceState(
      null,
      '',
      buildHashRoute({
        tab: 'overview',
        vsPair: pair ? { a: pair.a, b: pair.b } : undefined,
      }),
    );
  };

  const factionsById = useMemo(
    () => new Map(factions.map((f) => [f.id, f])),
    [],
  );

  const summary = useMemo(
    () =>
      getTournamentSummary(
        factions,
        tournament.matches,
        tournament.currentRound,
        tournament.tiebreakerMode,
      ),
    [],
  );

  const standingsById = useMemo(
    () => new Map(summary.standings.map((r) => [r.factionId, r])),
    [summary.standings],
  );

  const handleInspectFaction = (factionId: string) => {
    selectFactionWithHash(factionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const progressPct =
    summary.totalMatches > 0
      ? Math.round((summary.playedCount / summary.totalMatches) * 100)
      : 0;

  const displayedMatchup = tournament.currentRound
    ? { info: tournament.currentRound, isPreview: false }
    : previewPair
      ? {
          info: {
            round: tournament.matches.length + 1,
            a: previewPair.a,
            b: previewPair.b,
          },
          isPreview: true,
        }
      : null;

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'standings', label: 'Standings' },
    { id: 'rounds', label: 'Rounds' },
    { id: 'factions', label: 'Factions' },
  ];

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => navigateTab('overview')}
          >
            <span className="brand-title">{tournament.title}</span>
            <span className="brand-sub">9 IFs, 36 rounds</span>
          </button>

          <nav className="nav-links" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activeTab === item.id ? 'is-active' : ''}`}
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={() => navigateTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="main-content">
        {activeTab === 'overview' && (
          <>
            <div className="progress-bar-wrap">
              <div className="progress-meta">
                <span className="progress-heading">
                  {summary.isComplete
                    ? 'Tournament complete'
                    : tournament.currentRound
                      ? `Round ${tournament.currentRound.round} underway`
                      : tournament.matches.length === 0
                        ? 'Ready for Round 1'
                        : `After Round ${tournament.matches.length}`}
                </span>
                <span className="progress-counts tabular">
                  {summary.playedCount} of {summary.totalMatches} matches completed ({progressPct}%)
                </span>
              </div>
              <div className="progress-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            {summary.isComplete && summary.leaders.length > 0 ? (
              <section className="champion-banner" aria-label="Tournament champion">
                <span className="champion-label">
                  {summary.isTiedLeader ? 'Co-Champions' : 'Champion'}
                </span>
                <h1 className="champion-name">
                  {summary.leaders.map((l) => l.name).join(' & ')}
                </h1>
                <p className="section-sub">
                  Finished with {summary.leaders[0].points} points across 8 matches.
                </p>
              </section>
            ) : displayedMatchup ? (
              (() => {
                const fA = factionsById.get(displayedMatchup.info.a);
                const fB = factionsById.get(displayedMatchup.info.b);
                if (!fA || !fB) return null;
                return (
                  <VsPoster
                    roundInfo={displayedMatchup.info}
                    totalMatches={summary.totalMatches}
                    factionA={fA}
                    factionB={fB}
                    standingA={standingsById.get(fA.id)}
                    standingB={standingsById.get(fB.id)}
                    isPreview={displayedMatchup.isPreview}
                    onInspectFaction={handleInspectFaction}
                  />
                );
              })()
            ) : (
              <section className="vs-poster" aria-label="Tournament introduction">
                <div
                  style={{
                    padding: '2.75rem 2.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                    maxWidth: '64ch',
                  }}
                >
                  <h1
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-display)',
                      fontSize: 'clamp(2.2rem, 4.5vw, 3.4rem)',
                      fontWeight: 600,
                      lineHeight: 1.02,
                    }}
                  >
                    Nine IF timelines. One round-robin bracket.
                  </h1>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.98rem', lineHeight: 1.6 }}>
                    {tournament.subtitle}
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => navigateTab('factions')}
                    >
                      Browse all 9 rosters
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => navigateTab('standings')}
                    >
                      View full table & matrix
                    </button>
                  </div>
                </div>
              </section>
            )}

            <div className="overview-grid">
              <section className="section" style={{ marginBottom: 0 }}>
                <div className="section-header">
                  <h2 className="section-title">Current standings</h2>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => navigateTab('standings')}
                  >
                    Full table & matrix
                  </button>
                </div>
                <StandingsTable
                  standings={summary.standings}
                  factionsById={factionsById}
                  compact
                  onInspectFaction={handleInspectFaction}
                />
              </section>

              <DrawRandomizer
                remainingPairings={summary.remainingPairings}
                factionsById={factionsById}
                previewPair={previewPair}
                hasActiveRound={Boolean(tournament.currentRound)}
                isComplete={summary.isComplete}
                onSelectPreview={selectPreviewWithHash}
              />
            </div>
          </>
        )}

        {activeTab === 'standings' && (
          <StandingsView
            factions={factions}
            factionsById={factionsById}
            matches={tournament.matches}
            standings={summary.standings}
            onInspectFaction={handleInspectFaction}
          />
        )}

        {activeTab === 'rounds' && (
          <RoundsView
            factions={factions}
            factionsById={factionsById}
            matches={tournament.matches}
            currentRound={tournament.currentRound}
            highlightRound={highlightRound}
          />
        )}

        {activeTab === 'factions' && (
          <FactionsView
            factions={factions}
            standingsById={standingsById}
            selectedFactionId={selectedFactionId}
            onSelectFaction={selectFactionWithHash}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>
            Re:Zero IF Round-Robin Tournament — read-only public tracker hosted on GitHub Pages.
          </span>
          {tournament.redditSeriesUrl ? (
            <a href={tournament.redditSeriesUrl} target="_blank" rel="noreferrer">
              Follow the Reddit series
            </a>
          ) : (
            <span>Results updated directly via repository commits.</span>
          )}
        </div>
      </footer>
    </div>
  );
}
