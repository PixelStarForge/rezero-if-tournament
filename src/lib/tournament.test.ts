import { describe, expect, it } from 'vitest';
import type { Faction, MatchRecord } from '../types';
import {
  buildHeadToHeadMatrix,
  canonicalPairKey,
  computeStandings,
  findSharedFighters,
  generateAllPairings,
  getRemainingPairings,
  getTournamentSummary,
  searchFactionsByCharacter,
  toRomanNumeral,
} from './tournament';
import { buildHashRoute, parseHashRoute } from './hashRoute';

const makeFactions = (ids: string[]): Faction[] =>
  ids.map((id) => ({
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    routeTitle: `${id} IF`,
    origin: 'Test',
    accent: '#9E84E8',
    accentSoft: 'rgba(158, 132, 232, 0.14)',
    crest: id,
    summary: '',
    members: [],
  }));

const NINE_IDS = [
  'envy',
  'pride',
  'wrath',
  'sloth',
  'greed',
  'gluttony',
  'revenge',
  'sasageru',
  'alcor',
];

describe('canonicalPairKey', () => {
  it('returns identical key regardless of argument order', () => {
    expect(canonicalPairKey('pride', 'envy')).toBe('envy::pride');
    expect(canonicalPairKey('envy', 'pride')).toBe('envy::pride');
  });

  it('throws on self-match', () => {
    expect(() => canonicalPairKey('envy', 'envy')).toThrow();
  });
});

describe('generateAllPairings', () => {
  it('generates exactly 36 unique pairings for 9 factions with no self matches', () => {
    const factions = makeFactions(NINE_IDS);
    const pairs = generateAllPairings(factions);
    expect(pairs).toHaveLength(36);

    const keys = new Set(pairs.map((p) => p.key));
    expect(keys.size).toBe(36);
    for (const pair of pairs) {
      expect(pair.a).not.toBe(pair.b);
    }
  });
});

describe('getRemainingPairings', () => {
  it('removes played matches even when reversed, and excludes currentRound', () => {
    const factions = makeFactions(['envy', 'pride', 'wrath']);
    const matches: MatchRecord[] = [{ round: 1, a: 'pride', b: 'envy', winner: 'pride' }];
    const remaining = getRemainingPairings(factions, matches, {
      round: 2,
      a: 'wrath',
      b: 'envy',
    });
    expect(remaining.map((p) => p.key)).toEqual(['pride::wrath']);
  });
});

describe('computeStandings', () => {
  it('computes wins, losses, points, streak, form, and remaining opponents', () => {
    const factions = makeFactions(['envy', 'pride', 'wrath']);
    const matches: MatchRecord[] = [
      { round: 1, a: 'envy', b: 'pride', winner: 'pride' },
      { round: 2, a: 'pride', b: 'wrath', winner: 'pride' },
    ];
    const rows = computeStandings(factions, matches, 'head_to_head');

    expect(rows[0].factionId).toBe('pride');
    expect(rows[0].rank).toBe(1);
    expect(rows[0].points).toBe(2);
    expect(rows[0].wins).toBe(2);
    expect(rows[0].losses).toBe(0);
    expect(rows[0].streak).toEqual({ type: 'W', count: 2 });
    expect(rows[0].form).toEqual(['W', 'W']);
    expect(rows[0].remaining).toBe(0);

    const envy = rows.find((r) => r.factionId === 'envy')!;
    expect(envy.remainingOpponents).toEqual(['wrath']);
    expect(envy.streak).toEqual({ type: 'L', count: 1 });
  });

  it('resolves a 2-way tie with head-to-head winner ahead', () => {
    const factions = makeFactions(['envy', 'pride', 'wrath', 'sloth']);
    const matches: MatchRecord[] = [
      // pride & envy both finish with 2 pts; envy beat pride head-to-head
      { round: 1, a: 'envy', b: 'pride', winner: 'envy' },
      { round: 2, a: 'envy', b: 'wrath', winner: 'envy' },
      { round: 3, a: 'pride', b: 'wrath', winner: 'pride' },
      { round: 4, a: 'pride', b: 'sloth', winner: 'pride' },
      { round: 5, a: 'envy', b: 'sloth', winner: 'sloth' },
    ];
    const rows = computeStandings(factions, matches, 'head_to_head');
    expect(rows[0].factionId).toBe('envy');
    expect(rows[1].factionId).toBe('pride');
    expect(rows[0].tiebreakNote).toContain('H2H');
    expect(rows[0].rank).toBe(1);
    expect(rows[1].rank).toBe(2);
  });

  it('handles a 3-way circular tie deterministically without crashing', () => {
    const factions = makeFactions(['alpha', 'beta', 'gamma']);
    const matches: MatchRecord[] = [
      { round: 1, a: 'alpha', b: 'beta', winner: 'alpha' },
      { round: 2, a: 'beta', b: 'gamma', winner: 'beta' },
      { round: 3, a: 'gamma', b: 'alpha', winner: 'gamma' },
    ];
    const rows = computeStandings(factions, matches, 'head_to_head');
    expect(rows.map((r) => r.factionId)).toEqual(['alpha', 'beta', 'gamma']);
    expect(rows.every((r) => r.rank === 1 && r.isTiedRank)).toBe(true);
  });

  it('keeps equal ranks in shared tiebreaker mode', () => {
    const factions = makeFactions(['envy', 'pride', 'wrath']);
    const matches: MatchRecord[] = [
      { round: 1, a: 'envy', b: 'pride', winner: 'envy' },
      { round: 2, a: 'pride', b: 'wrath', winner: 'pride' },
    ];
    const rows = computeStandings(factions, matches, 'shared');
    expect(rows[0].rank).toBe(1);
    expect(rows[1].rank).toBe(1);
    expect(rows[0].isTiedRank).toBe(true);
  });

  it('caps form pips at the last 5 matches', () => {
    const factions = makeFactions(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    const matches: MatchRecord[] = [
      { round: 1, a: 'a', b: 'b', winner: 'b' },
      { round: 2, a: 'a', b: 'c', winner: 'a' },
      { round: 3, a: 'a', b: 'd', winner: 'a' },
      { round: 4, a: 'a', b: 'e', winner: 'e' },
      { round: 5, a: 'a', b: 'f', winner: 'a' },
      { round: 6, a: 'a', b: 'g', winner: 'a' },
    ];
    const rows = computeStandings(factions, matches, 'head_to_head');
    const aRow = rows.find((r) => r.factionId === 'a')!;
    expect(aRow.form).toEqual(['W', 'W', 'L', 'W', 'W']);
    expect(aRow.streak).toEqual({ type: 'W', count: 2 });
  });
});

describe('buildHeadToHeadMatrix', () => {
  it('marks self, win, loss, and pending cells accurately', () => {
    const factions = makeFactions(['envy', 'pride', 'wrath']);
    const matches: MatchRecord[] = [{ round: 1, a: 'envy', b: 'pride', winner: 'pride' }];
    const matrix = buildHeadToHeadMatrix(factions, matches);
    expect(matrix['envy']['envy'].status).toBe('self');
    expect(matrix['envy']['pride'].status).toBe('loss');
    expect(matrix['pride']['envy'].status).toBe('win');
    expect(matrix['envy']['wrath'].status).toBe('pending');
  });
});

describe('getTournamentSummary', () => {
  it('detects completion and champion at 36/36', () => {
    const factions = makeFactions(NINE_IDS);
    const pairs = generateAllPairings(factions);
    // envy always wins its matches; otherwise lex-first wins
    const matches: MatchRecord[] = pairs.map((p, idx) => ({
      round: idx + 1,
      a: p.a,
      b: p.b,
      winner: p.a === 'envy' || p.b === 'envy' ? 'envy' : p.a,
    }));
    const summary = getTournamentSummary(factions, matches, null, 'head_to_head');
    expect(summary.totalMatches).toBe(36);
    expect(summary.playedCount).toBe(36);
    expect(summary.remainingCount).toBe(0);
    expect(summary.isComplete).toBe(true);
    expect(summary.leaders).toHaveLength(1);
    expect(summary.leaders[0].factionId).toBe('envy');
  });
});

describe('toRomanNumeral', () => {
  it('formats round numbers cleanly', () => {
    expect(toRomanNumeral(1)).toBe('I');
    expect(toRomanNumeral(9)).toBe('IX');
    expect(toRomanNumeral(14)).toBe('XIV');
    expect(toRomanNumeral(36)).toBe('XXXVI');
  });
});

describe('contention math', () => {
  it('flags eliminated and clinched factions accurately', () => {
    const factions = makeFactions(['a', 'b', 'c']);
    const matches: MatchRecord[] = [
      { round: 1, a: 'a', b: 'b', winner: 'a' },
      { round: 2, a: 'a', b: 'c', winner: 'a' },
    ];
    const rows = computeStandings(factions, matches, 'head_to_head');
    const a = rows.find((r) => r.factionId === 'a')!;
    const b = rows.find((r) => r.factionId === 'b')!;
    expect(a.maxPoints).toBe(2);
    expect(a.contention).toBe('clinched');
    expect(b.maxPoints).toBe(1);
    expect(b.contention).toBe('eliminated');
  });
});

describe('findSharedFighters', () => {
  it('matches mirror allies including parenthetical variants and separates Subaru', () => {
    const gluttony = makeFactions(['gluttony'])[0];
    gluttony.members = [{ name: 'Natsuki Subaru' }, { name: 'Shaula' }];
    const sasageru = makeFactions(['sasageru'])[0];
    sasageru.members = [{ name: 'Natsuki Subaru' }, { name: 'Shaula (Scorpion)' }, { name: 'Lumera' }];

    expect(findSharedFighters(gluttony, sasageru)).toEqual({
      sharedAllies: ['Shaula'],
      bothHaveSubaru: true,
    });
  });
});

describe('searchFactionsByCharacter', () => {
  it('finds every faction matching character name or role', () => {
    const factions = makeFactions(['pride', 'revenge', 'sloth']);
    factions[0].members = [{ name: 'Elsa Granhiert', role: 'Bowel Hunter' }];
    factions[1].members = [{ name: 'Elsa Granhiert', role: 'Bowel Hunter' }];
    factions[2].members = [{ name: 'Halibel', role: 'The Admirer' }];

    const results = searchFactionsByCharacter(factions, 'elsa');
    expect(results.map((r) => r.faction.id)).toEqual(['pride', 'revenge']);
  });
});

describe('hashRoute', () => {
  it('round-trips faction, round, and vs preview URLs cleanly', () => {
    expect(parseHashRoute(buildHashRoute({ tab: 'factions', factionId: 'revenge' }))).toEqual({
      tab: 'factions',
      factionId: 'revenge',
    });
    expect(parseHashRoute(buildHashRoute({ tab: 'rounds', roundNumber: 7 }))).toEqual({
      tab: 'rounds',
      roundNumber: 7,
    });
    expect(
      parseHashRoute(buildHashRoute({ tab: 'overview', vsPair: { a: 'pride', b: 'revenge' } })),
    ).toEqual({
      tab: 'overview',
      vsPair: { a: 'pride', b: 'revenge' },
    });
  });
});
