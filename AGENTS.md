# AGENTS.md

## Rules

- The app's brand glyph lives in one reusable component under `src/components/tools/` and is imported by every surface that shows it, so the symbol stays identical in the header, the hero and the planner. Why: duplicated inline SVGs drift apart as soon as one surface is tweaked.
- User-facing brand name and symbol are project memory (`mem://brand`), not hardcoded guesses — read them before changing any copy or icon.
- Every chart number (planets, houses, moon phase, transit aspects) comes from `src/lib/astro.ts`, which wraps the Swiss Ephemeris (`swisseph-wasm`; its .wasm/.data are copied to `public/wasm/`). Why: one engine keeps results matching astro.com.
- Firebase Auth owns signed-in identity; user profiles are stored in Firestore at `users/{uid}`.
- Planner events stay in a synchronous localStorage cache and are mirrored per signed-in user to Firestore at `planner/{uid}` via `use-cloud-sync`. Why: keeps the drag-and-drop store synchronous while syncing devices.
- Daily AI tips are generated server-side in the `daily-insight` function, once per user per day, and cached in `daily_insights`. The astrologer chat requires a verified Firebase account and uses the `astrologer-chat` Supabase Edge Function; server-side quota failures must fail closed. Express must not expose a Gemini fallback endpoint.
- The Google Calendar access token is kept in memory only; never persist it in localStorage or sessionStorage.
- Native date/time inputs always sit in `min-w-0` cells, stack to one column when the panel is narrow, and drop the native look (`appearance: none`, global rule in `src/index.css`). Why: iOS/iPadOS Safari ignores the grid track width otherwise, so they spill past the card edge and collide with the neighbouring field.
