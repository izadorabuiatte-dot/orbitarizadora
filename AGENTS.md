# AGENTS.md

## Rules

- The app's brand glyph lives in one reusable component under `src/components/tools/` and is imported by every surface that shows it, so the symbol stays identical in the header, the hero and the planner. Why: duplicated inline SVGs drift apart as soon as one surface is tweaked.
- User-facing brand name and symbol are project memory (`mem://brand`), not hardcoded guesses — read them before changing any copy or icon.
