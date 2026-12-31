import type { ActiveTab } from '../types';

export interface ParsedHashRoute {
  tab: ActiveTab;
  factionId?: string;
  vsPair?: { a: string; b: string };
  roundNumber?: number;
}

export function parseHashRoute(hash: string): ParsedHashRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean || clean === 'overview') return { tab: 'overview' };
  if (clean === 'standings') return { tab: 'standings' };
  if (clean === 'rounds') return { tab: 'rounds' };
  if (clean === 'factions') return { tab: 'factions' };

  if (clean.startsWith('faction/')) {
    const id = decodeURIComponent(clean.slice('faction/'.length));
    if (id) return { tab: 'factions', factionId: id };
  }

  if (clean.startsWith('round/')) {
    const num = Number(clean.slice('round/'.length));
    if (Number.isInteger(num) && num > 0) {
      return { tab: 'rounds', roundNumber: num };
    }
  }

  if (clean.startsWith('vs/')) {
    const raw = decodeURIComponent(clean.slice('vs/'.length));
    const parts = raw.split('-').filter(Boolean);
    if (parts.length === 2 && parts[0] !== parts[1]) {
      return { tab: 'overview', vsPair: { a: parts[0], b: parts[1] } };
    }
  }

  return { tab: 'overview' };
}

export function buildHashRoute(route: ParsedHashRoute): string {
  if (route.tab === 'factions' && route.factionId) {
    return `#faction/${encodeURIComponent(route.factionId)}`;
  }
  if (route.tab === 'rounds' && route.roundNumber) {
    return `#round/${route.roundNumber}`;
  }
  if (route.tab === 'overview' && route.vsPair) {
    return `#vs/${encodeURIComponent(route.vsPair.a)}-${encodeURIComponent(route.vsPair.b)}`;
  }
  if (route.tab === 'overview') return '#overview';
  return `#${route.tab}`;
}
