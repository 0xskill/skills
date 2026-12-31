---
name: x-post-image-maker
description: Turn a sentence, X post or Twitter thread into shareable text cards. Use for quote graphics, tweet images and illustrated threads. Render one landscape and one portrait PNG per post, an overview and copyable image descriptions.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# X post image maker

Use Node.js 18+ locally. Never sign in, post, schedule or call X APIs.

1. Keep one card per supplied post in order, or one for a sentence. Preserve wording,
   URLs and language unless asked to edit. Never invent a quote, endorsement, metric or
   author. Use only the supplied name or handle for `credit`. Omit it when unknown.
   Draw no X logo, simulated post UI or engagement counts.
2. Write `cards.json` in a clean output folder. Replace the sample. Pick `quote` for
   centered editorial type, `terminal` for monospace, `note` for a taped memo or
   `index` for a numbered poster. Each row can override `layout`. Use `\n` for an
   intentional break. Keep the words identical across both sizes.
   For brand colors, set `colors` with `background`, `text` and `accent` in `#RRGGBB`
   at the top level or replace all three on a card. Against the background, keep
   text contrast at least 4.5:1 and accent contrast at least 3:1.
3. Write `alt` in the copy's language. Include the message, any attribution and useful
   visual context. Both crops share that description. Summarize the sheet in `overviewAlt`.
   Keep each within [X's 1,000-character limit](references/x-limits.md).

```json
{
  "layout": "note",
  "credit": "Map club",
  "cards": [
    { "text": "Fold with the legend facing out.", "alt": "A yellow note from Map club reads “Fold with the legend facing out.”" }
  ],
  "overviewAlt": "Landscape and portrait versions of the Map club folding reminder."
}
```

Run from the output folder. Set `SKILL_DIR` to the folder containing this file.
Install dependencies once. See [fonts and rendering](references/rendering.md) for requirements.

```sh
SKILL_DIR=.agents/skills/x-post-image-maker
npm install --prefix .x-render --no-save --no-audit --no-fund @resvg/resvg-js@2.6.2 fontkit@2.0.4
node "$SKILL_DIR/scripts/render-cards.mjs" cards.json
node "$SKILL_DIR/scripts/check-cards.mjs" cards.json
```

Open `overview.png` and every file in `cards/`. Check glyphs, order, line breaks, spacing
and both margins. Body type stops at 36 px, credit at 24 px. Resolve every `FIX` in the
spec, rerun both scripts and require exit 0. Try another layout before changing words.
If exact text still cannot fit or an emoji is unsupported, identify the problem to the user.

Hand over `cards/` (1600×900 and 1080×1350 per post), `overview.png` and `alt-text.md`.
Report the count and check result. Recommend one size per post. Keep the overview for review.
