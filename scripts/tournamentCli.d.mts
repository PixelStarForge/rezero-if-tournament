import type { Faction, Pairing, TournamentState } from '../src/types';

export function canonicalPairKey(a: string, b: string): string;
export function generateAllPairings(factions: Faction[]): Pairing[];
export function getRemainingPairings(factions: Faction[], state: TournamentState): Pairing[];
export function drawNextRound(
  factions: Faction[],
  state: TournamentState,
  rng?: () => number,
): TournamentState;
export function recordWinner(
  factions: Faction[],
  state: TournamentState,
  winnerId: string,
  meta?: {
    votesA?: number;
    votesB?: number;
    redditUrl?: string;
    note?: string;
    date?: string;
  },
): TournamentState;
export function undoLastMatch(state: TournamentState): TournamentState;
export function formatRedditPost(factions: Faction[], state: TournamentState): string;
