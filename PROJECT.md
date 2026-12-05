# Movie Store App — Project Handoff

Personal video-store style movie library + AI concierge.  
Web + PWA, freemium, minimal ongoing maintenance.

**Repo:** https://github.com/drakefish/movie-store-app  
**Live:** https://app.drafishe.workers.dev (Cloudflare)

---

## Current Status

**Phase 1 complete** (as of Dec 2026)

- Vite + React app structure
- Library persistence (`localStorage` + JSON export/import)
- Return Slip logging with TMDB search + posters/metadata
- Film Box detail view
- Bottom navigation (Clerk / Log / Library)
- Warm Blockbuster/VHS visual direction applied
- Original Ask the Clerk concierge preserved

---

## Design System

### Palette
| Role | Hex | Usage |
|------|-----|-------|
| Background | `#0e0c0a` | Page base (warm charcoal) |
| Surface | `#161410` / `#12100e` | Cards, forms, nav |
| Border | `#2a241c` | Soft edges |
| Text | `#e8e0d4` | Primary |
| Muted | `#8a8070` | Labels, meta |
| Accent | `#f5c518` | Blockbuster yellow — active states, stars, labels |

### Atmosphere
- Subtle radial glows (warm brown top-left, cool blue bottom-right)
- Very light film-grain overlay (`body::before`)
- Soft shadows instead of hard borders
- Ticket/slip language (“RETURN SLIP”, “MEMBERSHIP”, “FILM BOX”)

### Typography
- **Headers:** Cormorant Garamond (serif, slightly elegant)
- **Body / UI:** DM Sans

### Navigation
Bottom bar with three items (Clerk / Log / Library).  
Active state fills with `#f5c518`. Sits clear of form content.

---

## Data Model

Library records are stored in `localStorage` under `movieStoreLibrary_v1`.

```json
{
  "id": "uuid",
  "title": "",
  "year": null,
  "status": "watched",
  "rating": 0,
  "verdict": "mixed",
  "worked": { "tags": [], "notes": "" },
  "didnt": { "tags": [], "notes": "" },
  "review": "",
  "watchedOn": null,
  "watchedWith": "",
  "rewatch": false,
  "streamingOn": [],
  "posterPath": null,
  "overview": "",
  "genres": [],
  "runtime": null,
  "tmdbId": null,
  "addedAt": "iso",
  "updatedAt": "iso"
}
```

**Verdicts:** loved, liked, mixed, didnt, bailed  
**Tags:** pacing, performances, score, visuals, ending, writing, rewatchable

---

## Tech Choices

| Concern | Choice | Notes |
|---------|--------|-------|
| Framework | Vite + React | Single-page, easy Cloudflare deploy |
| Persistence | `localStorage` | No backend yet; JSON export/import as backup |
| Metadata | TMDB API | Free tier; key in `VITE_TMDB_API_KEY` |
| Recommendations | Claude (existing clerk) | Streaming verification via web search tool |
| Deploy | Cloudflare Workers/Pages | Auto-rebuilds on push to `main` |
| Monetization | Freemium (planned) | Feature flags later; no payments yet |

### Environment
```bash
# .env (never commit)
VITE_TMDB_API_KEY=your_key_here
```

---

## Project Structure

```
src/
  App.jsx                  # Shell, nav, library view
  movie_concierge.jsx      # Ask the Clerk
  components/
    ReturnSlip.jsx         # Logging form
    FilmBox.jsx            # Detail modal
  lib/
    library.js             # Data helpers, persistence
    tmdb.js                # Search + details
  main.jsx
  index.css
```

---

## Running Locally

```bash
git clone https://github.com/drakefish/movie-store-app.git
cd movie-store-app
cp .env.example .env
# add TMDB key to .env
npm install
npm run dev
```

On a phone: run the above on a computer, then open the machine’s local IP from the phone on the same network.

---

## Planned Phases

### Phase 2 — Store Floor
- Visual shelves (New Releases, Classics, etc.)
- Status filters (watched / watchlist / back room)
- Better empty states

### Phase 3 — Smarter Clerk
- Library-aware recommendations
- Taste profile built from ratings + tags
- “Four more” that respects what you’ve already logged

### Phase 4 — Membership
- Freemium gates (export, unlimited logging, advanced recommendations)
- Simple subscription flow
- Membership card UI

### Later
- PWA install prompts
- Optional cloud sync
- Commercial TMDB license if the product makes money

---

## Design Principles (VHS / Blockbuster)

- Warm, slightly worn surfaces — not pure black
- Yellow ticket accents
- Paper-slip and case language
- Generous spacing on forms
- Physical-object cues (spines, stickers, “please rewind” tone)
- Keep the AI concierge feeling like a knowledgeable clerk, not a chatbot

---

## Notes for Future Sessions

- The full original cinematic Clerk UI lives in the root `movie_concierge.jsx` (older version). The version under `src/` is currently simplified.
- TMDB attribution is required: “This product uses the TMDB API but is not endorsed or certified by TMDB.”
- Floating actions were tried first; bottom nav was chosen because it doesn’t cover form fields.
- All library data is local only. Export regularly until cloud sync exists.

---

*Last updated: December 2026*
