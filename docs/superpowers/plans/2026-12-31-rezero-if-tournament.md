# Re:Zero IF Round-Robin Tournament Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static GitHub Pages tournament site for the 9-IF Re:Zero round-robin Reddit series, with dynamic standings, head-to-head matrix, randomized unplayed draw preview, faction dossiers with art/credit slots, screenshot-ready VS matchup poster, and a local CLI for committing official results.

**Architecture:** Vite + React + TypeScript single-page app with pure TypeScript tournament logic (`src/lib/tournament.ts`) shared conceptually with a zero-dependency Node operator CLI (`scripts/tournament.mjs`). All state lives in `src/data/tournament.json` and static rosters in `src/data/factions.json`. No backend, no public edit controls, GitHub Actions deploys `dist/` to GitHub Pages.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS (or clean CSS custom properties + modular stylesheets), Vitest, Lucide React (minimal icons only), Node ESM CLI.

**Spec:** `docs/superpowers/specs/2026-12-31-rezero-if-tournament-design.md`

## Global Constraints
- 9 IF factions, single round-robin = exactly 36 unique pairings (`a < b` canonical key, never self-match, never duplicate).
- 1 point per win; no draws; standings sort by Points desc, then Head-to-Head among tied teams, then Win %, then alphabetical.
- Public GitHub Pages site has zero editing controls, zero tokens, zero backend calls.
- No spoiler shields.
- Distinct visual identity: midnight-indigo canvas (`#10131C`), warm ivory ink (`#EDEAE2`), Cormorant Garamond + Plus Jakarta Sans, faction-tinted VS poster wings, sentence-case UI labels, no neon glows or generic card-soup.
- Every character supports `imageUrl`, `sourceName`, `sourceUrl`, `isOfficial`; empty `imageUrl` renders a styled archival monogram plate with zero broken `<img>` tags.

## Review Focus
1. **Duplicate / reversed pairings (`pride` vs `envy` after `envy` vs `pride`):** Canonical pair key must prevent the same two IFs from ever being drawn or recorded twice.
2. **Invalid winner ID or winner not in the drawn pair:** CLI `win` and UI logic must reject winners outside `{match.a, match.b}`.
3. **Three-way (or larger) ties at equal points:** Head-to-head tiebreaker must degrade gracefully (mini-league points among tied group, then alphabetical) instead of oscillating or crashing.
4. **Tournament completion (36/36 played):** Randomizer, "Next Draw", and CLI `draw` must clearly show the Champion (or Co-Champions) state and refuse extra draws.
5. **Local GitHub Pages subpath (`/<repo-name>/`) and mobile viewport (~390px):** Vite `base: './'` (or env-driven) and responsive tables/matrix scroll containers ensure assets and VS poster never break on mobile or Pages subpaths.

---

### Task 1: Project Scaffold & Data Files
- Scaffold Vite + React + TypeScript + Vitest in repo root (`package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`).
- Create `src/types.ts` with `Faction`, `Member`, `Match`, `CurrentRound`, `TournamentState`, `StandingRow`, `MatrixCell`.
- Create `src/data/factions.json` with all 9 IFs, exact corrected rosters (including Subaru on Sloth, Greed, Sasageru; Revenge IF with Subaru, Elsa, Ferris, Beatrice, Patrasche, Mimi), mineral/ink accent hexes, route subtitles, and art attribution slots.
- Create `src/data/tournament.json` with empty initial tournament state (`matches: []`, `currentRound: null`, `tiebreakerMode: "head_to_head"`).
- Add `.github/workflows/deploy.yml` for GitHub Pages deployment.

### Task 2: Pure Tournament Logic (TDD)
- Write failing Vitest suite in `src/lib/tournament.test.ts` covering:
  - 36 unique pairings generated for 9 factions, no self-matches, canonical ordering.
  - Remaining pairings shrink accurately regardless of `(a, b)` vs `(b, a)` match order.
  - Standings compute `played`, `wins`, `losses`, `points`, `winPct`, `streak`, `form` (last 5).
  - Head-to-head tiebreaker resolves 2-way ties correctly and handles 3-way circular ties deterministically without error.
  - Head-to-head matrix marks wins, losses, pending, and diagonal cells accurately.
  - Completion detection (`isComplete`, `leaders`, `isTiedLeader`) at 36/36.
- Implement `src/lib/tournament.ts`.
- Run `npx vitest run` to verify green.

### Task 3: Local Operator CLI (`scripts/tournament.mjs`) (TDD)
- Write tests in `scripts/tournament.test.ts` (or invoke CLI helpers via Vitest) covering:
  - `draw` picks only unplayed pairings and refuses if a round is already pending or 36/36 done.
  - `win` validates winner belongs to `currentRound`, appends match, clears `currentRound`, preserves optional `votesA`, `votesB`, `redditUrl`, `note`.
  - `undo` pops last match cleanly.
  - `reddit` outputs clean Markdown with matchup rosters, standings table, and site link.
- Implement `scripts/tournament.mjs` (pure ESM Node, zero extra deps).
- Verify with `npx vitest run`.

### Task 4: Visual Identity, Faction Crests & UI Views
- Implement design tokens and base CSS in `src/index.css` (midnight indigo canvas, warm ivory ink, Cormorant Garamond + Plus Jakarta Sans, tabular numerals for scores, responsive rules, `prefers-reduced-motion`).
- Build `src/components/FactionCrest.tsx` with 9 distinct, clean geometric monoline SVG crests (one per IF).
- Build `src/components/VsPoster.tsx`: screenshot-ready matchup poster with dual faction-tinted wings, crest watermarks, roster lists, current records, and clean round caption.
- Build `src/components/DrawRandomizer.tsx`: smooth deceleration wheel/reel that previews unplayed pairings (clearly labeled as preview — official draws happen via repo commit).
- Build `src/components/StandingsView.tsx`: sortable/dynamic standings ledger with form pips, streak, tie-breaker indicator, remaining count, and interactive 9×9 Head-to-Head Matrix with cell detail readout.
- Build `src/components/RoundsView.tsx`: played matches archive (with winner badges, optional votes, Reddit links) + unplayed fixtures browser filterable by faction.
- Build `src/components/FactionsView.tsx`: 9 faction dossiers with member portrait plates (real image if `imageUrl` set, intentional archival monogram plate otherwise) + explicit source/credit links.
- Assemble `src/App.tsx` with clean header navigation (Overview, Standings, Rounds, Factions) and footer progress summary.

### Task 5: Build, Test & Visual Verification
- Run `npx vitest run` and `npm run build` cleanly.
- Preview locally and verify no console errors, clean mobile & desktop layout, and accurate rendering of both the empty initial state and a mocked mid-tournament state (without committing mock data).
- Commit clean repository changes.
