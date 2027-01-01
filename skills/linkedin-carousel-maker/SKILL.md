---
name: linkedin-carousel-maker
description: Turn a brief, tutorial or comparison into a LinkedIn document post. Use to make a swipeable PDF carousel, individual portrait or square PNGs, an overview and a counted document title and feed post with a page transcript.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# LinkedIn carousel maker

Work locally in the user's language. Never sign in, fetch posts, use LinkedIn
APIs or publish. Avoid logos and imitation interfaces.

1. Identify the reader, point, facts and next action. Ask only about missing
   essentials. If you cannot ask, flag essential gaps like `[date]` in the
   user's language and omit optional unknowns. Never invent claims, clients,
   outcomes, numbers, quotes, sources or URLs. Use `stat` only for a number the
   buyer supplied. For `quote` the buyer must supply both words and attribution.
2. Open with a specific question or promise. Answer one point at a time.
   Choose [layouts](references/layouts.md) by content. Avoid three consecutive
   pages of one layout. A NOTE prompts review. End with an action or takeaway.
   Choose [pattern and colors](references/design.md) explicitly for the topic.
3. Create `carousel/` and write UTF-8 `carousel/carousel.json`. Replace the
   example. Choose `portrait` (1080×1350) or `square` (1080×1080) as requested.
   These are our choices. Use the supplied name or URL for `credit`, or omit it.
   Translate all four labels. Give the document a clear title and a useful post.

```json
{
  "format": "portrait",
  "pattern": "folds",
  "colors": "linen",
  "credit": "Paper Club",
  "title": "Folding a map with the key visible",
  "post": "Before your next walk, find the key on your map. Try folding from the other end.",
  "labels": {
    "title": "Document title",
    "post": "Post",
    "pages": "Text of each page",
    "points": "code points"
  },
  "pages": [
    { "layout": "cover", "composition": "poster", "headline": "Where is the {{map key}}?" },
    {
      "layout": "step",
      "value": "01",
      "headline": "Start at the far edge",
      "body": "Fold toward the key."
    },
    { "layout": "closing", "headline": "Can you still see the key?", "icon": "search" }
  ]
}
```

From the parent of `carousel/`, use Node.js 18+ with full ICU. Set `SKILL_DIR`
to this file's directory. Install once. See [local setup](references/rendering.md).

```sh
SKILL_DIR=.agents/skills/linkedin-carousel-maker
export npm_config_cache="$PWD/.npm-cache"
npm install --prefix .linkedin-render --no-save --no-audit --no-fund @resvg/resvg-js@2.6.2 fontkit@2.0.4
node "$SKILL_DIR/scripts/render-carousel.mjs" carousel/carousel.json
node "$SKILL_DIR/scripts/check-carousel.mjs" carousel/carousel.json
```

## Delivery gate

The delivered `carousel.pdf` **must be written by `render-carousel.mjs` and pass
`check-carousel.mjs`**. Rerun both after every edit. Require both exits to be 0
and resolve every FIX. Never redraw or edit the PDF with another tool. That
invalidates the verified dimensions, page count, counts and page transcript.
Use `art`, `code`, `tree`, `table` or another recipe to fit unusual material.
If the kit cannot express a requirement, tell the buyer exactly what is missing.

Open the overview, PDF and PNGs. Check mobile legibility, glyphs, sequence,
facts, links and counts. Deliver only `carousel/` with `carousel.json`,
`carousel.pdf`, `pages/`, `overview.png` and `post.md`. Never rename it or zip it.
Report size, page count, checks, assumptions and gaps. Upload only the PDF
as one document. Paste the first two blocks into the title and post fields.
The page images lack selectable or screen-reader text. Offer the third block
for the post or comments. Recount edits against [verified limits](references/linkedin-limits.md).
