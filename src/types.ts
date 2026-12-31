export interface Member {
  name: string;
  role?: string;
  imageUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  isOfficial?: boolean;
}

export interface Faction {
  id: string;
  name: string;
  routeTitle: string;
  origin: string;
  accent: string;
  accentSoft: string;
  crest: string;
  summary: string;
  bannerUrl?: string;
  bannerSourceName?: string;
  bannerSourceUrl?: string;
  members: Member[];
}

export interface CurrentRound {
  round: number;
  a: string;
  b: string;
  redditUrl?: string;
  note?: string;
}

export interface MatchRecord {
  round: number;
  a: string;
  b: string;
  winner: string;
  votesA?: number;
  votesB?: number;
  redditUrl?: string;
  note?: string;
  date?: string;
}

export type TiebreakerMode = 'head_to_head' | 'shared';

export interface TournamentState {
  title: string;
  subtitle: string;
  siteUrl: string;
  redditSeriesUrl: string;
  tiebreakerMode: TiebreakerMode;
  currentRound: CurrentRound | null;
  matches: MatchRecord[];
}

export interface Pairing {
  key: string;
  a: string;
  b: string;
}

export interface StandingRow {
  factionId: string;
  name: string;
  routeTitle: string;
  accent: string;
  rank: number;
  isTiedRank: boolean;
  played: number;
  wins: number;
  losses: number;
  points: number;
  winPct: number;
  streak: { type: 'W' | 'L' | 'none'; count: number };
  form: Array<'W' | 'L'>;
  remaining: number;
  remainingOpponents: string[];
  maxPoints: number;
  contention: 'clinched' | 'alive' | 'eliminated';
  tiebreakNote?: string;
}

export interface MatrixCell {
  rowId: string;
  colId: string;
  status: 'self' | 'pending' | 'win' | 'loss';
  match?: MatchRecord;
}

export type ActiveTab = 'overview' | 'standings' | 'rounds' | 'factions';
