import { describe, expect, it } from 'vitest';
import type { Faction, TournamentState } from '../src/types';
import {
  drawNextRound,
  formatRedditPost,
  recordWinner,
  undoLastMatch,
} from './tournamentCli.mjs';

const factions: Faction[] = [
  {
    id: 'envy',
    name: 'Envy',
    routeTitle: 'Main Route',
    origin: 'Main',
    accent: '#9E84E8',
    accentSoft: '',
    crest: 'envy',
    summary: '',
    members: [{ name: 'Natsuki Subaru' }, { name: 'Emilia' }],
  },
  {
    id: 'pride',
    name: 'Pride',
    routeTitle: 'Ayamatsu IF',
    origin: 'Arc 1',
    accent: '#D44D47',
    accentSoft: '',
    crest: 'pride',
    summary: '',
    members: [{ name: 'Natsuki Subaru' }, { name: 'Elsa Granhiert' }],
  },
  {
    id: 'wrath',
    name: 'Wrath',
    routeTitle: 'Oboreru IF',
    origin: 'Arc 2',
    accent: '#DB803B',
    accentSoft: '',
    crest: 'wrath',
    summary: '',
    members: [{ name: 'Natsuki Subaru' }, { name: 'Halibel' }],
  },
];

const emptyState = (): TournamentState => ({
  title: 'Re:Zero IF Tournament',
  subtitle: 'Test',
  siteUrl: 'https://example.github.io/rezero-if-tournament/',
  redditSeriesUrl: '',
  tiebreakerMode: 'head_to_head',
  currentRound: null,
  matches: [],
});

describe('tournamentCli', () => {
  it('draws a unique unplayed round and refuses duplicate draw while pending', () => {
    const s1 = drawNextRound(factions, emptyState(), () => 0);
    expect(s1.currentRound).toEqual({ round: 1, a: 'envy', b: 'pride' });
    expect(() => drawNextRound(factions, s1, () => 0)).toThrow(/already active/i);
  });

  it('rejects winner outside the active matchup', () => {
    const s1 = drawNextRound(factions, emptyState(), () => 0);
    expect(() => recordWinner(factions, s1, 'wrath')).toThrow(/not in round/i);
  });

  it('records a valid winner, clears currentRound, and preserves metadata', () => {
    const s1 = drawNextRound(factions, emptyState(), () => 0);
    const s2 = recordWinner(factions, s1, 'pride', {
      votesA: 42,
      votesB: 89,
      redditUrl: 'https://reddit.com/r/Re_Zero/comments/abc',
      note: 'Closest round yet',
      date: '2026-12-31',
    });
    expect(s2.currentRound).toBeNull();
    expect(s2.matches).toHaveLength(1);
    expect(s2.matches[0]).toEqual({
      round: 1,
      a: 'envy',
      b: 'pride',
      winner: 'pride',
      votesA: 42,
      votesB: 89,
      redditUrl: 'https://reddit.com/r/Re_Zero/comments/abc',
      note: 'Closest round yet',
      date: '2026-12-31',
    });
  });

  it('refuses to draw once all pairings are played', () => {
    let state = emptyState();
    for (let i = 0; i < 3; i++) {
      state = drawNextRound(factions, state, () => 0);
      state = recordWinner(factions, state, state.currentRound!.a);
    }
    expect(() => drawNextRound(factions, state, () => 0)).toThrow(/complete/i);
  });

  it('undoes the last recorded match cleanly', () => {
    let state = drawNextRound(factions, emptyState(), () => 0);
    state = recordWinner(factions, state, 'envy');
    const undone = undoLastMatch(state);
    expect(undone.matches).toHaveLength(0);
    expect(undone.currentRound).toEqual({ round: 1, a: 'envy', b: 'pride' });
  });

  it('formats a ready-to-paste Reddit Markdown post', () => {
    const s1 = drawNextRound(factions, emptyState(), () => 0);
    const md = formatRedditPost(factions, s1);
    expect(md).toContain('Round 1');
    expect(md).toContain('Envy');
    expect(md).toContain('Pride');
    expect(md).toContain('Elsa Granhiert');
    expect(md).toContain('| Rank | Faction |');
    expect(md).toContain('https://example.github.io/rezero-if-tournament/');
  });
});
