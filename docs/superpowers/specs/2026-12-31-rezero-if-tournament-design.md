# Re:Zero IF Round-Robin Tournament — Design Spec

## Intent & Audience
A public, static GitHub Pages companion site for a Reddit post series pitting **9 Re:Zero IF factions** against each other in a single round-robin tournament (**36 unique matches**, random draw order, **1 point per win**). Public visitors browse the live standings, head-to-head matrix, match archive, and team dossiers (with artwork and source credits). Only the repository owner updates official results, by editing/running commands locally and committing to GitHub.

## Goals
- Display all 9 IF factions, their exact corrected rosters, and per-character artwork slots with explicit source/credit attribution.
- Automatically compute dynamic standings, win/loss records, form pips, streaks, tie-breakers (head-to-head), and remaining matches strictly from `public/data/tournament.json` (or `src/data/tournament.json`).
- Guarantee every pair fights **at most once** (36 unique pairings total).
- Provide a smooth, tactile **Match Draw / Randomizer** (previewing any remaining unplayed pair) and a **VS Match Card** designed to be screenshotted cleanly for Reddit posts.
- Provide a zero-backend **operator workflow** (CLI script + clean JSON schema) that draws the next round, records a winner + optional Reddit link/votes, and generates ready-to-paste Reddit Markdown.
- Deploy cleanly to **GitHub Pages** via GitHub Actions.

## Non-Goals & Anti-Goals
- **No public editing / no backend auth:** Public visitors cannot record results or mutate state. No Supabase/Firebase, no exposed API keys, no fake JS password gates.
- **No spoiler shields:** Explicitly opted out by the owner.
- **No "AI slop" UI:** No glowing neon purple gradients, glassmorphism blobs, bouncy rounded-pill card soup, or generic SaaS dashboard templates.

## Constraints
- Static hosting on GitHub Pages (Vite static build with correct `base` path).
- All tournament state committed in version control (`data/tournament.json`) so history is auditable and reversible.
- Zero broken or uncredited images: characters render cleanly whether an image URL/local file is present or not.

## Approaches Considered
1. **Static JSON in Repo + Local Operator CLI + GitHub Pages (Chosen):**
   - Zero infrastructure, zero tokens in browsers, literally only someone with repo commit access can modify official results.
   - Trade-off: updates take ~30–60s to rebuild on GitHub Pages after `git push`. Matches the owner's stated workflow ("I will do it from here and commit").
2. **GitHub API Commit via Browser Admin Panel (Rejected):**
   - Convenient in-browser editing, but requires managing a GitHub PAT in `localStorage`. Unnecessary since updates will happen from the repo directly.
3. **External Backend / Database (Rejected):**
   - Real-time auth/writes, but introduces external accounts, configuration, and maintenance overhead for a once-per-post Reddit series.

## The 9 IF Factions (Corrected Rosters)
| IF | Route Subtitle | Accent (Mineral Ink) | Roster |
| --- | --- | --- | --- |
| **Envy** | Main Route | Amethyst `#9B7EDE` | Subaru, Emilia, Beatrice (Beako), Garfiel, Otto, Petra, Frederica |
| **Pride** | *Ayamatsu* | Vermilion `#C83E37` | Subaru, Elsa, Meili, Ferris, Otto, Fire Spirit |
| **Wrath** | *Oboreru* | Burnt Ochre `#C96F32` | Subaru, Halibel, Cecilus, Emilia, Puck |
| **Sloth** | *Rem IF* | Glacier Slate `#5B9BB8` | Subaru\*, Rem, Halibel, Zarestia |
| **Greed** | *Kasaneru* | Tarnished Brass `#C6A24C` | Subaru\*, Emilia, Garfiel, Echidna, Roswaal, Beatrice (Beako) |
| **Gluttony** | *Tsugihagu* | Bone Ash `#B8AFA0` | Subaru, Shaula |
| **Revenge** | *Aganau* | Dried Rust `#8F2D3A` | Subaru, Elsa, Ferris, Beatrice, Patrasche, Mimi |
| **Sasageru** | *Sasageru* | Verdigris Jade `#4E947A` | Subaru\*, Lumera, Arakiya, Madelyn, Beatrice (Beako), Witch of Melancholy, Shaula (Scorpion), Nicola Suwen |
| **Alcor** | *Lost in Memories* | Eclipse Indigo `#5B6EC2` | Alcor, Tesera, Shion / Lilac |

*\*Default inclusion per "each team will be their IF's Subaru and his allies." Confirmable before build.*

## Visual Direction ("Dark Archival Gospel / Tournament Ledger")
- **Palette:** Warm matte obsidian (`#0D0C0B` / `#141210` / `#1B1815`), bone-white primary ink (`#ECE6DC`), muted stone secondary ink (`#9E9589`), razor-thin `1px` rules (`#2C2824`). One restrained mineral accent color per IF.
- **Typography:**
  - Display / headings: **Cormorant Garamond** (editorial serif, Roman numerals for rounds I–XXXVI, italic route subtitles).
  - Body / UI: **IBM Plex Sans**.
  - Tables / stats / matrix: **IBM Plex Mono** with `tabular-nums`.
- **Signature Visual Elements:**
  - Custom minimal geometric **SVG sigil/crest per IF** (monoline archival bookplate marks, no clip-art).
  - Sharp `2px` bookplate framing, hairline dividers, subtle paper/grain noise overlay, dramatic full-bleed **VS Matchup Poster** section.
  - Restrained motion: mechanical tick/deceleration on the randomizer draw, crisp rule highlights on row hover, smooth tab/view switching (`prefers-reduced-motion` respected).

## Information Architecture (Single App, 4 Clean Views)
1. **Chronicle (Home):** Progress strip (`Round X / 36`), featured **Active / Next Matchup** VS poster (screenshot-ready for Reddit), compact top standings snapshot, and the **Next Draw Randomizer** preview for unplayed pairings.
2. **Standings & Matrix:** Full dynamic points table (Rank, IF, Pld, W, L, Pts, Streak, Form, Tie-breaker note, Remaining Opponents) + interactive **9×9 Head-to-Head Matrix** (click any cell to inspect that pairing).
3. **Rounds Archive:** Filterable log of all played matches (Round #, Roman numeral, winner/loser, optional vote tally, optional direct Reddit thread link) plus collapsible list of remaining unplayed pairings.
4. **Factions (Dossiers):** Grid of all 9 IFs opening rich roster dossiers where each member card shows portrait artwork (or an intentional typographic monogram frame when no URL is supplied yet), character name, role tag, and explicit source attribution link.

## Data Schema & Operator Workflow
- `src/data/factions.json`: Static faction metadata (name, subtitle, accent color, crest ID, roster members with `name`, `role`, `imageUrl`, `sourceName`, `sourceUrl`, `isOfficial`).
- `src/data/tournament.json`: Mutable tournament state:
  - `tournamentTitle`, `redditSeriesUrl`, `tiebreakerMode` (`"head_to_head"` | `"shared"`)
  - `currentRound` (optional drawn matchup awaiting a winner: `{ round, a, b, redditUrl? }`)
  - `matches`: array of `{ round, a, b, winner, redditUrl?, votesA?, votesB?, note?, date? }`
- `scripts/tournament.mjs` (local Node CLI, never exposed publicly):
  - `node scripts/tournament.mjs status` — prints standings & remaining match count.
  - `node scripts/tournament.mjs draw` — randomly draws one unplayed pair into `currentRound` (guaranteed unique).
  - `node scripts/tournament.mjs win <factionId> [--votesA N --votesB M --reddit URL --note "..."]` — records the winner, clears `currentRound`, validates integrity.
  - `node scripts/tournament.mjs undo` — reverts the last recorded match.
  - `node scripts/tournament.mjs reddit` — prints ready-to-paste Reddit Markdown (title, matchup roster, current standings table, link to site).

## What's Left to the Builder
- Exact Vite + React + TypeScript scaffolding and Tailwind/CSS token implementation.
- Clean geometric SVG crests for each of the 9 IFs.
- Subtle CSS grain texture and responsive mobile layout (Reddit mobile visitors are a huge chunk of traffic!).
- GitHub Actions workflow `.github/workflows/deploy.yml` for GitHub Pages deployment.
- Unit tests (Vitest) covering: 36 unique pairings, no duplicate/self matches, standings/tie-breaker sorting, CLI draw/win/undo validation.
