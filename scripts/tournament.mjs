#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  drawNextRound,
  formatRedditPost,
  getRemainingPairings,
  recordWinner,
  undoLastMatch,
} from './tournamentCli.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const factionsPath = resolve(rootDir, 'src/data/factions.json');
const tournamentPath = resolve(rootDir, 'src/data/tournament.json');

const factions = JSON.parse(readFileSync(factionsPath, 'utf8'));
const state = JSON.parse(readFileSync(tournamentPath, 'utf8'));

function save(nextState) {
  writeFileSync(tournamentPath, `${JSON.stringify(nextState, null, 2)}\n`, 'utf8');
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const val = args[i + 1];
    if (val === undefined || val.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = val;
      i += 1;
    }
  }
  return flags;
}

const [, , command = 'status', ...rest] = process.argv;
const byId = new Map(factions.map((f) => [f.id, f]));

try {
  switch (command) {
    case 'status': {
      const total = (factions.length * (factions.length - 1)) / 2;
      const remaining = getRemainingPairings(factions, state);
      console.log(`Played: ${state.matches.length}/${total} | Unplayed left: ${remaining.length}`);
      if (state.currentRound) {
        const a = byId.get(state.currentRound.a);
        const b = byId.get(state.currentRound.b);
        console.log(
          `Active Round ${state.currentRound.round}: ${a.name} (${a.id}) vs ${b.name} (${b.id})`,
        );
      } else {
        console.log('Active Round: none (run "npm run tournament -- draw" to roll next pairing)');
      }
      break;
    }

    case 'draw': {
      const next = drawNextRound(factions, state);
      save(next);
      const a = byId.get(next.currentRound.a);
      const b = byId.get(next.currentRound.b);
      console.log(
        `Drew Round ${next.currentRound.round}: ${a.name} (${a.id}) vs ${b.name} (${b.id})`,
      );
      console.log('Saved to src/data/tournament.json. Commit & push to publish.');
      break;
    }

    case 'win': {
      const winnerId = rest[0];
      if (!winnerId) {
        throw new Error('Usage: npm run tournament -- win <factionId> [--votesA N --votesB N --reddit URL --note "..."]');
      }
      const flags = parseFlags(rest.slice(1));
      const meta = {
        votesA: flags.votesA !== undefined ? Number(flags.votesA) : undefined,
        votesB: flags.votesB !== undefined ? Number(flags.votesB) : undefined,
        redditUrl: typeof flags.reddit === 'string' ? flags.reddit : undefined,
        note: typeof flags.note === 'string' ? flags.note : undefined,
        date: typeof flags.date === 'string' ? flags.date : undefined,
      };
      const next = recordWinner(factions, state, winnerId, meta);
      save(next);
      const last = next.matches[next.matches.length - 1];
      console.log(`Recorded Round ${last.round} winner: ${byId.get(last.winner).name}`);
      console.log('Saved to src/data/tournament.json. Commit & push to publish.');
      break;
    }

    case 'undo': {
      const next = undoLastMatch(state);
      save(next);
      console.log(
        `Reverted Round ${next.currentRound.round}. It is now active again (${next.currentRound.a} vs ${next.currentRound.b}).`,
      );
      break;
    }

    case 'reddit': {
      console.log(formatRedditPost(factions, state));
      break;
    }

    case 'help':
    default: {
      console.log('Re:Zero IF Tournament Operator CLI');
      console.log('');
      console.log('Commands:');
      console.log('  npm run tournament -- status');
      console.log('  npm run tournament -- draw');
      console.log('  npm run tournament -- win <factionId> [--votesA N --votesB N --reddit URL --note "..."]');
      console.log('  npm run tournament -- undo');
      console.log('  npm run tournament -- reddit');
      break;
    }
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
