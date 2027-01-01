---
name: linkedin-banner-maker
description: Make a LinkedIn profile background or company Page cover from a name, a short message and optional brand colors or a supplied image. Use for three upload-ready PNG choices, an avatar overlap preview and a marked margin proof.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# LinkedIn banner maker

Work locally. Never sign in, call LinkedIn, read profiles or publish. Use the
user's language for all copy and explanations. No LinkedIn logo, imitation UI
or sourced portraits. Use only the user's facts and imagery.

1. Identify the person or brand, one useful line and any required details. Ask
   only about missing essentials. If you can't ask, use the supplied topic as a
   heading and mark essential gaps like `[name]` in the user's language. Skip
   optional unknowns. Never invent titles, clients, numbers, results or URLs.
2. Default to `personal` (1584×396). For a company Page use `company` (1512×256).
   Keep Page text especially brief and centered, away from edges and the lower
   right, following [LinkedIn's cover guidance](https://www.linkedin.com/help/lms/answer/a567368).
3. Create `banner/` and write UTF-8 `banner/banner.json`. Replace the example.
   Use up to three short `keywords` **or** a single `url`, or omit both.
   Omit `layout` for three designs. If requested, choose `signal` (bold lead),
   `verse` (centered), `tabs` (keyword strip) or `mosaic` (brand first) for
   three variations of that layout. For an explicit keyword strip use `tabs`.
   Choose three distinct names in `pattern` by subject and set `colors` to
   one named palette or the supplied brand colors. Both fields are required.
   See [patterns, colors and optional art](references/design.md).
   For the user's own background see [photo and type setup](references/rendering.md).

```json
{
  "target": "personal",
  "pattern": ["folds", "tiles", "weave"],
  "name": "Paper Club",
  "headline": "Fold a map with the key in view",
  "keywords": ["Maps", "Folds", "Paper"],
  "colors": { "background": "#102D36", "text": "#FFFAEB", "accent": "#D0F86A" }
}
```

From the parent of `banner/` use Node.js 18+ with full ICU. Point `SKILL_DIR` at this file's
directory. Install once and rerun both scripts after edits.

```sh
SKILL_DIR=.agents/skills/linkedin-banner-maker
export npm_config_cache="$PWD/.npm-cache"
npm install --prefix .linkedin-render --no-save --no-audit --no-fund @resvg/resvg-js@2.6.2 fontkit@2.0.4
node "$SKILL_DIR/scripts/render-banner.mjs" banner/banner.json
node "$SKILL_DIR/scripts/check-banner.mjs" banner/banner.json
```

Open all three options, `overview.png` and `banner-safe-area.png`. Check glyphs,
contrast, spacing and crop. Resolve every FIX and require both exits to be 0.
Report any required copy or brand shade that cannot fit or pass. Never silently
change it. Deliver the `banner/` folder with `banner.json`, `banner-1.png`, `banner-2.png`, `banner-3.png`
and both previews. Never rename the folder or zip it. Explain the target, dimensions, assumptions,
gaps and check result. Choose **one** clean banner to upload. The personal photo circle, rounded
company logo square and tinted edges show [our estimated margins](references/rendering.md).
LinkedIn gives no fixed overlap coordinates. Have the user preview
on mobile and desktop before saving. See [verified limits](references/linkedin-limits.md).
