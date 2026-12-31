---
name: tiktok-slideshow-maker
description: Make a TikTok Photo Mode slideshow from a topic, outline or supplied text. Use for a swipeable tutorial, comparison, list or set of portrait graphics. Render individual PNGs and JPEGs, an overview, a margin preview and checked title and description.
license: MIT. The full text is in LICENSE.txt
compatibility: Node.js 18 or newer with full ICU, npm and installed system fonts. Internet needed for dependency installation.
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# TikTok slideshow maker

Work locally. Never log in, publish, query TikTok or fetch trends. Use the user's
language for the images, caption and explanations unless asked otherwise.

1. Identify the topic, viewer, concrete details and next action. Ask only for a
   missing subject or essential fact. Keep supplied wording when requested. Avoid
   invented numbers, results, claims, links, TikTok logos and simulated app UI.
2. Plan **2–35** pages. Open with a specific question or promise the slides answer.
   Give each middle page one job. Finish with a useful action or summary. Set `role`
   only on the first (`hook`) and last (`cta` or `summary`) pages.
3. In a clean output directory write `slides.json`. Replace the example. Use a short
   repeatable `series` label. Pick just the fields shown for each layout, in any order.
   A list takes 2–5 short items. Compare uses two labeled statements. Use a number
   only for a supplied fact or the actual count of things shown. Use `\n` to guide
   breaks. Optional top-level `colors` needs three #RRGGBB values, both inks at least
   4.5:1 against the background. Keep the caption useful without copying every slide.

```json
{
  "series": "Map desk",
  "title": "Fold a map with the key in view",
  "description": "Find the key first. Then start folding at the opposite edge.",
  "colors": { "background": "#FFF7E6", "text": "#1B2242", "accent": "#B52E10" },
  "slides": [
    { "role": "hook", "layout": "headline", "headline": "Lost the map key?", "body": "Try starting at the other edge." },
    { "layout": "number", "value": "2", "headline": "Two edges to compare" },
    { "layout": "compare", "headline": "Which end first?", "top": "Near edge — the key folds in.", "bottom": "Far edge — the key stays out." },
    { "role": "cta", "layout": "list", "headline": "Try a fold", "items": ["Find the key.", "Fold from the far side.", "Check that the key is visible."] }
  ]
}
```

Run here. Set `SKILL_DIR` to this file's directory. Install once, then rerun both
scripts after edits. See [setup and type](references/rendering.md).

```sh
SKILL_DIR=.agents/skills/tiktok-slideshow-maker
export npm_config_cache="$PWD/.npm-cache"
npm install --prefix .slide-render --no-save --no-audit --no-fund @resvg/resvg-js@2.6.2 fontkit@2.0.4 jpeg-js@0.4.4
node "$SKILL_DIR/scripts/render-slides.mjs" slides.json
node "$SKILL_DIR/scripts/check-slides.mjs" slides.json
```

Open `overview.png`, `safe-area.png` and each page. Check glyphs, spacing, order,
contrast and margins. Resolve every FIX and require both exits to be 0. If required
copy cannot fit or render, identify it to the user. Never silently drop it.

Deliver `slides.json`, `slides/`, both preview PNGs and `caption.md` by relative name.
Report the page count, checks and palette. Use one format in numeric order. JPEG is
listed for the posting API. Keep PNG originals and both previews separate from that
selection. Paste the first caption block as title and the second as description.
Explain [our conservative margins and API counts](references/tiktok-limits.md) and
recommend checking the actual crop and text fields in the app.
