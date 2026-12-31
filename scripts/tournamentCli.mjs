/**
 * Pure helper functions for the local operator CLI.
 * Zero external dependencies — usable directly in Node and Vitest.
 */

export function canonicalPairKey(a, b) {
  if (a === b) {
    throw new Error(`Invalid self-match for faction "${a}".`);
  }
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function generateAllPairings(factions) {
  const pairs = [];
  for (let i = 0; i < factions.length; i++) {
    for (let j = i + 1; j < factions.length; j++) {
      const idA = factions[i].id;
      const idB = factions[j].id;
      const [first, second] = idA < idB ? [idA, idB] : [idB, idA];
      pairs.push({ key: canonicalPairKey(first, second), a: first, b: second });
    }
  }
  return pairs;
}

export function getRemainingPairings(factions, state) {
  const used = new Set(state.matches.map((m) => canonicalPairKey(m.a, m.b)));
  if (state.currentRound) {
    used.add(canonicalPairKey(state.currentRound.a, state.currentRound.b));
  }
  return generateAllPairings(factions).filter((p) => !used.has(p.key));
}

export function drawNextRound(factions, state, rng = Math.random) {
  if (state.currentRound) {
    throw new Error(
      `Round ${state.currentRound.round} (${state.currentRound.a} vs ${state.currentRound.b}) is already active. Record a winner or undo before drawing again.`,
    );
  }
  const remaining = getRemainingPairings(factions, state);
  if (remaining.length === 0) {
    throw new Error('Tournament is complete — no unplayed pairings remain.');
  }
  const index = Math.floor(rng() * remaining.length);
  const picked = remaining[Math.min(index, remaining.length - 1)];
  return {
    ...state,
    currentRound: {
      round: state.matches.length + 1,
      a: picked.a,
      b: picked.b,
    },
  };
}

export function recordWinner(factions, state, winnerId, meta = {}) {
  const validIds = new Set(factions.map((f) => f.id));
  if (!validIds.has(winnerId)) {
    throw new Error(`Unknown faction "${winnerId}". Valid IDs: ${[...validIds].join(', ')}`);
  }
  if (!state.currentRound) {
    throw new Error('No active round. Run "draw" first.');
  }
  const { round, a, b } = state.currentRound;
  if (winnerId !== a && winnerId !== b) {
    throw new Error(`Faction "${winnerId}" is not in round ${round} (${a} vs ${b}).`);
  }

  const record = {
    round,
    a,
    b,
    winner: winnerId,
  };
  if (typeof meta.votesA === 'number' && Number.isFinite(meta.votesA)) {
    record.votesA = meta.votesA;
  }
  if (typeof meta.votesB === 'number' && Number.isFinite(meta.votesB)) {
    record.votesB = meta.votesB;
  }
  if (meta.redditUrl) record.redditUrl = meta.redditUrl;
  if (meta.note) record.note = meta.note;
  record.date = meta.date || new Date().toISOString().slice(0, 10);

  return {
    ...state,
    currentRound: null,
    matches: [...state.matches, record],
  };
}

export function undoLastMatch(state) {
  if (state.matches.length === 0) {
    throw new Error('No recorded matches to undo.');
  }
  const last = state.matches[state.matches.length - 1];
  return {
    ...state,
    currentRound: {
      round: last.round,
      a: last.a,
      b: last.b,
    },
    matches: state.matches.slice(0, -1),
  };
}

function buildQuickStandings(factions, matches) {
  const rows = factions.map((f) => {
    let w = 0;
    let l = 0;
    for (const m of matches) {
      if (m.a !== f.id && m.b !== f.id) continue;
      if (m.winner === f.id) w += 1;
      else l += 1;
    }
    return {
      id: f.id,
      name: f.name,
      routeTitle: f.routeTitle,
      played: w + l,
      wins: w,
      losses: l,
      points: w,
    };
  });
  rows.sort((x, y) => y.points - x.points || x.name.localeCompare(y.name));
  let rank = 1;
  return rows.map((row, idx) => {
    if (idx > 0 && row.points !== rows[idx - 1].points) {
      rank = idx + 1;
    }
    return { ...row, rank };
  });
}

export function formatRedditPost(factions, state) {
  const byId = new Map(factions.map((f) => [f.id, f]));
  const totalMatches = (factions.length * (factions.length - 1)) / 2;
  const standings = buildQuickStandings(factions, state.matches);

  const lines = [];
  if (state.currentRound) {
    const a = byId.get(state.currentRound.a);
    const b = byId.get(state.currentRound.b);
    lines.push(
      `# Re:Zero IF Tournament — Round ${state.currentRound.round}/${totalMatches}: **${a.name} (${a.routeTitle}) vs ${b.name} (${b.routeTitle})**`,
    );
    lines.push('');
    lines.push(
      `Every IF faces every other IF once. Winner earns **1 point**. Comment or vote for who wins this matchup!`,
    );
    lines.push('');
    lines.push(`## ${a.name} — ${a.routeTitle}`);
    lines.push(a.members.map((m) => `- ${m.name}`).join('\n'));
    lines.push('');
    lines.push(`## ${b.name} — ${b.routeTitle}`);
    lines.push(b.members.map((m) => `- ${m.name}`).join('\n'));
    lines.push('');
  } else {
    lines.push(`# Re:Zero IF Tournament — Standings (${state.matches.length}/${totalMatches})`);
    lines.push('');
  }

  lines.push('## Current Standings');
  lines.push('| Rank | Faction | Played | W | L | Pts |');
  lines.push('| :---: | :--- | :---: | :---: | :---: | :---: |');
  for (const row of standings) {
    lines.push(
      `| ${row.rank} | **${row.name}** (${row.routeTitle}) | ${row.played} | ${row.wins} | ${row.losses} | **${row.points}** |`,
    );
  }

  if (state.siteUrl) {
    lines.push('');
    lines.push(`Live bracket, head-to-head matrix & rosters: ${state.siteUrl}`);
  }

  return lines.join('\n');
}
