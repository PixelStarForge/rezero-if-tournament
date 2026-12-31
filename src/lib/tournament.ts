import type {
  CurrentRound,
  Faction,
  MatchRecord,
  MatrixCell,
  Pairing,
  StandingRow,
  TiebreakerMode,
} from '../types';

export function canonicalPairKey(a: string, b: string): string {
  if (a === b) {
    throw new Error(`Invalid self-match for faction "${a}".`);
  }
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function generateAllPairings(factions: Faction[]): Pairing[] {
  const pairs: Pairing[] = [];
  for (let i = 0; i < factions.length; i++) {
    for (let j = i + 1; j < factions.length; j++) {
      const idA = factions[i].id;
      const idB = factions[j].id;
      const [first, second] = idA < idB ? [idA, idB] : [idB, idA];
      pairs.push({
        key: canonicalPairKey(first, second),
        a: first,
        b: second,
      });
    }
  }
  return pairs;
}

export function getRemainingPairings(
  factions: Faction[],
  matches: MatchRecord[],
  currentRound: CurrentRound | null = null,
): Pairing[] {
  const used = new Set<string>(matches.map((m) => canonicalPairKey(m.a, m.b)));
  if (currentRound) {
    used.add(canonicalPairKey(currentRound.a, currentRound.b));
  }
  return generateAllPairings(factions).filter((pair) => !used.has(pair.key));
}

export function computeStandings(
  factions: Faction[],
  matches: MatchRecord[],
  tiebreakerMode: TiebreakerMode = 'head_to_head',
): StandingRow[] {
  const sortedMatches = [...matches].sort((x, y) => x.round - y.round);

  const stats = new Map<
    string,
    {
      faction: Faction;
      played: number;
      wins: number;
      losses: number;
      history: Array<'W' | 'L'>;
      opponents: Set<string>;
    }
  >();

  for (const faction of factions) {
    stats.set(faction.id, {
      faction,
      played: 0,
      wins: 0,
      losses: 0,
      history: [],
      opponents: new Set(),
    });
  }

  for (const match of sortedMatches) {
    const aStats = stats.get(match.a);
    const bStats = stats.get(match.b);
    if (!aStats || !bStats) continue;

    const aWon = match.winner === match.a;
    aStats.played += 1;
    bStats.played += 1;
    aStats.opponents.add(match.b);
    bStats.opponents.add(match.a);

    if (aWon) {
      aStats.wins += 1;
      aStats.history.push('W');
      bStats.losses += 1;
      bStats.history.push('L');
    } else {
      bStats.wins += 1;
      bStats.history.push('W');
      aStats.losses += 1;
      aStats.history.push('L');
    }
  }

  const allIds = factions.map((f) => f.id);
  const rawRows: Array<{
    factionId: string;
    name: string;
    routeTitle: string;
    accent: string;
    played: number;
    wins: number;
    losses: number;
    points: number;
    winPct: number;
    streak: { type: 'W' | 'L' | 'none'; count: number };
    form: Array<'W' | 'L'>;
    remaining: number;
    remainingOpponents: string[];
    tiebreakNote?: string;
    miniPoints: number;
    miniWins: number;
    miniLosses: number;
    miniPlayed: number;
  }> = [];

  for (const entry of stats.values()) {
    const last = entry.history[entry.history.length - 1];
    let streakCount = 0;
    if (last) {
      for (let i = entry.history.length - 1; i >= 0; i--) {
        if (entry.history[i] === last) streakCount += 1;
        else break;
      }
    }
    const remainingOpponents = allIds.filter(
      (id) => id !== entry.faction.id && !entry.opponents.has(id),
    );
    rawRows.push({
      factionId: entry.faction.id,
      name: entry.faction.name,
      routeTitle: entry.faction.routeTitle,
      accent: entry.faction.accent,
      played: entry.played,
      wins: entry.wins,
      losses: entry.losses,
      points: entry.wins,
      winPct: entry.played > 0 ? Math.round((entry.wins / entry.played) * 1000) / 10 : 0,
      streak: last ? { type: last, count: streakCount } : { type: 'none', count: 0 },
      form: entry.history.slice(-5),
      remaining: remainingOpponents.length,
      remainingOpponents,
      miniPoints: 0,
      miniWins: 0,
      miniLosses: 0,
      miniPlayed: 0,
    });
  }

  // Group by points descending
  const groups = new Map<number, typeof rawRows>();
  for (const row of rawRows) {
    const bucket = groups.get(row.points) ?? [];
    bucket.push(row);
    groups.set(row.points, bucket);
  }

  const orderedPointValues = [...groups.keys()].sort((a, b) => b - a);
  const finalRows: StandingRow[] = [];
  let cursorRank = 1;

  const leaderPts = rawRows.reduce((max, r) => Math.max(max, r.points), 0);
  const totalPlayedAny = rawRows.some((r) => r.played > 0);
  const getContention = (row: (typeof rawRows)[number]): StandingRow['contention'] => {
    const maxPts = row.points + row.remaining;
    if (!totalPlayedAny) return 'alive';
    if (maxPts < leaderPts) return 'eliminated';
    const nobodyCanReach = rawRows.every(
      (other) => other.factionId === row.factionId || row.points > other.points + other.remaining,
    );
    if (nobodyCanReach) return 'clinched';
    return 'alive';
  };

  for (const pts of orderedPointValues) {
    const group = groups.get(pts)!;

    if (tiebreakerMode === 'head_to_head' && group.length > 1) {
      const groupIds = new Set(group.map((r) => r.factionId));
      const miniById = new Map(group.map((r) => [r.factionId, r]));

      for (const m of sortedMatches) {
        if (groupIds.has(m.a) && groupIds.has(m.b)) {
          const aRow = miniById.get(m.a)!;
          const bRow = miniById.get(m.b)!;
          aRow.miniPlayed += 1;
          bRow.miniPlayed += 1;
          if (m.winner === m.a) {
            aRow.miniPoints += 1;
            aRow.miniWins += 1;
            bRow.miniLosses += 1;
          } else {
            bRow.miniPoints += 1;
            bRow.miniWins += 1;
            aRow.miniLosses += 1;
          }
        }
      }

      const hasMiniSpread =
        group.some((r) => r.miniPlayed > 0) &&
        new Set(group.map((r) => r.miniPoints)).size > 1;

      if (hasMiniSpread) {
        group.sort((x, y) => {
          if (y.miniPoints !== x.miniPoints) return y.miniPoints - x.miniPoints;
          if (y.winPct !== x.winPct) return y.winPct - x.winPct;
          return x.name.localeCompare(y.name);
        });

        let groupRank = cursorRank;
        for (let i = 0; i < group.length; i++) {
          const row = group[i];
          const prev = i > 0 ? group[i - 1] : null;
          const next = i < group.length - 1 ? group[i + 1] : null;
          if (prev && prev.miniPoints !== row.miniPoints) {
            groupRank = cursorRank + i;
          }
          const isTied =
            (prev !== null && prev.miniPoints === row.miniPoints) ||
            (next !== null && next.miniPoints === row.miniPoints);

          finalRows.push({
            factionId: row.factionId,
            name: row.name,
            routeTitle: row.routeTitle,
            accent: row.accent,
            rank: groupRank,
            isTiedRank: isTied,
            played: row.played,
            wins: row.wins,
            losses: row.losses,
            points: row.points,
            winPct: row.winPct,
            streak: row.streak,
            form: row.form,
            remaining: row.remaining,
            remainingOpponents: row.remainingOpponents,
            maxPoints: row.points + row.remaining,
            contention: getContention(row),
            tiebreakNote: row.miniPlayed > 0 ? `H2H ${row.miniWins}–${row.miniLosses}` : undefined,
          });
        }
        cursorRank += group.length;
        continue;
      }
    }

    // Shared tie or single faction in bucket
    group.sort((x, y) => x.name.localeCompare(y.name));
    const isTied = group.length > 1;
    for (const row of group) {
      finalRows.push({
        factionId: row.factionId,
        name: row.name,
        routeTitle: row.routeTitle,
        accent: row.accent,
        rank: cursorRank,
        isTiedRank: isTied,
        played: row.played,
        wins: row.wins,
        losses: row.losses,
        points: row.points,
        winPct: row.winPct,
        streak: row.streak,
        form: row.form,
        remaining: row.remaining,
        remainingOpponents: row.remainingOpponents,
        maxPoints: row.points + row.remaining,
        contention: getContention(row),
      });
    }
    cursorRank += group.length;
  }

  return finalRows;
}

export function buildHeadToHeadMatrix(
  factions: Faction[],
  matches: MatchRecord[],
): Record<string, Record<string, MatrixCell>> {
  const matrix: Record<string, Record<string, MatrixCell>> = {};
  for (const row of factions) {
    matrix[row.id] = {};
    for (const col of factions) {
      matrix[row.id][col.id] = {
        rowId: row.id,
        colId: col.id,
        status: row.id === col.id ? 'self' : 'pending',
      };
    }
  }

  for (const match of matches) {
    if (!matrix[match.a]?.[match.b] || !matrix[match.b]?.[match.a]) continue;
    const aWon = match.winner === match.a;
    matrix[match.a][match.b] = {
      rowId: match.a,
      colId: match.b,
      status: aWon ? 'win' : 'loss',
      match,
    };
    matrix[match.b][match.a] = {
      rowId: match.b,
      colId: match.a,
      status: aWon ? 'loss' : 'win',
      match,
    };
  }

  return matrix;
}

export function getTournamentSummary(
  factions: Faction[],
  matches: MatchRecord[],
  currentRound: CurrentRound | null,
  tiebreakerMode: TiebreakerMode = 'head_to_head',
) {
  const totalMatches = (factions.length * (factions.length - 1)) / 2;
  const playedCount = matches.length;
  const remainingPairings = getRemainingPairings(factions, matches, currentRound);
  const unplayedCount = totalMatches - playedCount;
  const standings = computeStandings(factions, matches, tiebreakerMode);
  const isComplete = playedCount >= totalMatches && totalMatches > 0;
  const topRank = standings.length > 0 ? standings[0].rank : 1;
  const leaders =
    playedCount > 0 ? standings.filter((r) => r.rank === topRank) : [];

  return {
    totalMatches,
    playedCount,
    unplayedCount,
    remainingCount: remainingPairings.length,
    remainingPairings,
    standings,
    isComplete,
    leaders,
    isTiedLeader: leaders.length > 1,
  };
}

export function toRomanNumeral(num: number): string {
  const map: Array<[number, string]> = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, Math.floor(num));
  let result = '';
  for (const [value, symbol] of map) {
    while (n >= value) {
      result += symbol;
      n -= value;
    }
  }
  return result;
}

function normalizeCharacterKey(name: string): string {
  return name
    .replace(/\([^)]*\)/g, '')
    .trim()
    .toLowerCase();
}

export function findSharedFighters(
  factionA: Faction,
  factionB: Faction,
): { sharedAllies: string[]; bothHaveSubaru: boolean } {
  const bKeys = new Map<string, string>();
  for (const m of factionB.members) {
    bKeys.set(normalizeCharacterKey(m.name), m.name);
  }

  let bothHaveSubaru = false;
  const sharedAllies: string[] = [];
  const seen = new Set<string>();

  for (const m of factionA.members) {
    const key = normalizeCharacterKey(m.name);
    if (!bKeys.has(key) || seen.has(key)) continue;
    seen.add(key);
    if (key === 'natsuki subaru') {
      bothHaveSubaru = true;
    } else {
      sharedAllies.push(m.name.replace(/\([^)]*\)/g, '').trim());
    }
  }

  return { sharedAllies, bothHaveSubaru };
}

export function searchFactionsByCharacter(
  factions: Faction[],
  query: string,
): Array<{ faction: Faction; matchedMembers: string[] }> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const results: Array<{ faction: Faction; matchedMembers: string[] }> = [];
  for (const faction of factions) {
    const matchedMembers = faction.members
      .filter(
        (m) =>
          m.name.toLowerCase().includes(trimmed) ||
          (m.role ?? '').toLowerCase().includes(trimmed),
      )
      .map((m) => m.name);
    if (matchedMembers.length > 0) {
      results.push({ faction, matchedMembers });
    }
  }
  return results;
}
