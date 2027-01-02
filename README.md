# 9 Songs of My Life

A shareable **Pinterest-style mood board** of nine life-stage songs. Visitors browse visual pins, open a chapter board, and listen on Spotify or Apple Music. No visitor login.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Edit your nine songs

Content lives in [`src/data/chapters.ts`](src/data/chapters.ts).

For each chapter, set:

- `stage`, `mood`, `title`, `story`
- `seed` — the defining song
- `pins` — related tracks that appear on that mood board
- `moodTags` — keywords used by the enrich script
- optional `spotifyPlaylistUrl` / `appleMusicPlaylistUrl` for “Play this board”

## Covers and previews

Each board looks up its songs in Apple's public iTunes Search API, which needs no key. A match adds the album cover, a short preview and a direct Apple Music link. A result counts only when both title and artist match, so a song with no match keeps its drawn cover. Results are cached for 30 days.

Anything set by hand in `chapters.ts`, or merged in from enrich below, wins over the lookup.

## Enrich pins (album art + listen links)

1. Copy `.env.example` → `.env.local` and fill Spotify credentials (Apple Music optional).
2. Run:

```bash
npm run enrich
```

This writes `src/data/chapters.enriched.json` with resolved Spotify/Apple IDs, artwork, and listen URLs. Review it, then merge fields into `chapters.ts`.

### Create backing playlists

```bash
npm run spotify:auth   # once — saves SPOTIFY_REFRESH_TOKEN
npm run enrich -- --create-playlists
```

Spotify playlist URLs are written into the enriched JSON. Apple Music playlist creation also needs `APPLE_MUSIC_USER_TOKEN` (from MusicKit authorize in a browser).

> Note: Spotify’s `/v1/recommendations` endpoint is unavailable for new apps. Enrich expands boards via catalog search, artist top tracks, and your curated pins instead.

## Make your own nine

`/make` lets any visitor choose nine songs, one for each stage of life, and write a line about each. Songs can be searched through Apple's catalog or typed in.

- The board saves in the visitor's own browser. There are no accounts and no database.
- The share link carries the whole board after the `#` in the address (`/nine#…`), which browsers do not send to the server. A link is a snapshot, so later edits need a new one.
- **Save as a picture** draws a poster with the titles. It leaves out album art.

`src/lib/nine.ts` holds the format and its limits.

## Checks

```bash
npm run lint
npm run typecheck
npm test                          # songs, matching, addresses
npm run build
npx playwright install chromium
npm run test:e2e                  # the built site, with the song lookup stood in for
```

Set `CHROMIUM_PATH` to use a Chromium you already have.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Set `NEXT_PUBLIC_SITE_URL` if you use your own domain. Without it, the Vercel production address is used.
4. Deploy. Enrich credentials are **not** required on Vercel unless you later add server routes that call the APIs.

## Project map

| Path | Role |
| --- | --- |
| `src/app/page.tsx` | Hero + home masonry board |
| `src/app/songs/[id]/page.tsx` | Chapter pin board |
| `src/components/SongPin.tsx` | Image pin + listen overlay |
| `src/components/MasonryBoard.tsx` | Pinterest-style columns |
| `scripts/enrich-board.ts` | Expand tracks, fetch art, optional playlists |
| `scripts/spotify-auth.ts` | One-time Spotify OAuth helper |

## Social sharing

Homepage and each chapter generate Open Graph images. After deploy, share a chapter URL in iMessage / X / Slack to preview the card. Set `NEXT_PUBLIC_SITE_URL` so absolute OG URLs resolve correctly.

## SEO

`sitemap.xml` (home + every chapter) and `robots.txt` are generated automatically from `src/app/sitemap.ts` and `src/app/robots.ts`. Both read `NEXT_PUBLIC_SITE_URL`, so set it in production for absolute URLs.

## Browsing

- **All songs** (`/all`) — the full track list across every chapter, each with Spotify/Apple links and per-board play links.
- **Keyboard navigation** — on a chapter page, `←` / `→` move to the previous/next chapter.
- **In-modal players** — when a pin has a resolved `spotifyId` or `appleId` (via enrich), the pin modal shows an embedded Spotify/Apple mini-player. Until then it falls back to the album art and listen buttons.

## Accessibility

- The pin modal closes on `Esc`, locks background scroll while open, and returns focus to the pin that opened it.
- Animations and smooth scrolling are disabled when the visitor sets `prefers-reduced-motion`.
