# Re:Zero IF Round-Robin Tournament

A static GitHub Pages tracker for a 9-faction Re:Zero IF round-robin tournament (**36 unique matches**, 1 point per win, random draw order).

Public visitors can view live standings, the 9×9 head-to-head matrix, completed rounds, faction dossiers with artwork source credits, and a preview randomizer. **No public user can edit results** — all official draws and winners are committed directly to this repository.

## Participating Factions
- **Envy** (*Main Route*) — Natsuki Subaru, Emilia, Beatrice, Garfiel Tinsel, Otto Suwen, Petra Leyte, Frederica Baumann
- **Pride** (*Ayamatsu IF*) — Natsuki Subaru, Elsa Granhiert, Meili Portroute, Ferris, Otto Suwen, Fire Spirit
- **Wrath** (*Oboreru IF*) — Natsuki Subaru, Halibel, Cecilus Segmunt, Emilia, Puck
- **Sloth** (*Rem IF*) — Natsuki Subaru, Rem, Halibel, Zarestia
- **Greed** (*Kasaneru IF*) — Natsuki Subaru, Emilia, Garfiel Tinsel, Echidna, Roswaal L. Mathers, Beatrice
- **Gluttony** (*Tsugihagu IF*) — Natsuki Subaru, Shaula
- **Revenge** (*Aganau IF*) — Natsuki Subaru, Elsa Granhiert, Ferris, Beatrice, Patrasche, Mimi Pearlbaton
- **Sasageru** (*Sasageru IF*) — Natsuki Subaru, Lumera, Arakiya, Madelyn, Beatrice, Witch of Melancholy, Shaula (Scorpion), Nicola Suwen
- **Alcor** (*Lost in Memories*) — Alcor, Tesera, Shion / Lilac

## Updating the Tournament (Host Only)
All state lives in [`src/data/tournament.json`](src/data/tournament.json). Run the local helper CLI, then commit and push to trigger GitHub Pages deployment:

```bash
# Check progress & active round
npm run tournament -- status

# Randomly draw an unplayed pairing into currentRound
npm run tournament -- draw

# Generate ready-to-paste Reddit Markdown for the current round
npm run tournament -- reddit

# Record the winner (optional vote counts, Reddit link, and note)
npm run tournament -- win pride --votesA 42 --votesB 89 --reddit "https://reddit.com/r/Re_Zero/..." --note "Close fight"

# Undo the last recorded match if you made a typo
npm run tournament -- undo
```

Then publish:

```bash
git add src/data/tournament.json
git commit -m "Record round winner"
git push
```

## Adding Character Artwork & Source Credits
Edit [`src/data/factions.json`](src/data/factions.json) and fill in each member's fields (or place local images under `public/art/` and reference them as `./art/<file>.webp`):

```json
{
  "name": "Emilia",
  "role": "Royal Candidate",
  "imageUrl": "./art/emilia.webp",
  "sourceName": "LN Vol. 1 Illustration (Shinichirou Otsuka)",
  "sourceUrl": "https://rezero.fandom.com/wiki/Emilia",
  "isOfficial": true
}
```

Any member with an empty `imageUrl` renders a styled archival monogram plate with zero broken images.

## Development & GitHub Pages
```bash
npm install
npm test        # Vitest unit tests (logic + CLI)
npm run dev     # Local preview
npm run build   # Type-check + production bundle into dist/
```

To enable GitHub Pages: push this repository to GitHub (`main` branch), then open **Settings → Pages → Build and deployment → Source: GitHub Actions**. The included workflow at `.github/workflows/deploy.yml` runs tests, builds `dist/`, and deploys automatically.
