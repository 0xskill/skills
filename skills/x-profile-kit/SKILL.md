---
name: x-profile-kit
description: Create or refresh an X (Twitter) profile with three display names, three bios, one pinned post, verified counts and a rendered banner. Use for profile copy, a header image or an avatar overlap preview.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# X profile kit

Work locally with Node.js 18+. Never sign in, change an account, post or call X APIs.

1. Identify the account, audience, offer, voice and next action from the brief. Ask for
   a missing essential fact. Leave out unsupported achievements, testimonials, numbers,
   links and handles. Use the requested language or the user's language for all copy
   and explanations.
2. In `profile.json` draft three distinct display names and matching bios in the same
   order. Try identity, audience and task as different entry points. Keep the actual
   name recognizable. Write one standalone welcome post with a concrete next step.
   If a bio or the pin links out, include a top-level `linkReason` sentence, in the
   language of the copy, explaining the placement. Use a supplied URL only. See [field limits](references/x-limits.md).
3. Choose a [pattern and palette](references/header-design.md) for the account's subject
   and tone. Set `header.pattern` and `header.palette`. For supplied brand colors, replace
   `header.palette` with `header.colors` (`background`, `title`, `accent` in `#RRGGBB`).
   Give the header one short message and an optional subtitle. Replace the sample
   in a clean output directory.

```json
{
  "names": ["Map Club", "Map Club · Walkers", "Map Club · Folding maps"],
  "bios": ["We make folding maps.", "Paper maps for walkers.", "Find the fold lines on your walking map."],
  "pinned": "Welcome to Map Club. Fold along the dashed lines with the legend facing out so you can check the symbols on your walk.",
  "header": { "title": "Map Club", "subtitle": "Paper maps for walkers", "pattern": "folds", "palette": "atlas" }
}
```

From that directory run the following. Point `SKILL_DIR` at this file's folder.
Install dependencies once. See [fonts and rendering](references/rendering.md).

```sh
SKILL_DIR=.agents/skills/x-profile-kit
npm install --prefix .x-render --no-save --no-audit --no-fund @resvg/resvg-js@2.6.2 fontkit@2.0.4
node "$SKILL_DIR/scripts/render-header.mjs" profile.json
node "$SKILL_DIR/scripts/check-profile.mjs" profile.json
```

Read `profile.md`. Each letter pairs a name (/50) with a bio (/160). The pin (/280
weighted) follows. Open both 1500×500 PNGs. Verify spelling, legibility and clearance
from the tinted edges and avatar disk. Shorten crowded copy and rerun both commands
after edits. Resolve every `FIX` and require exit 0.

Deliver `profile.md`, `header.png` and `header-safe-area.png` by relative name. Recommend
a pairing and explain why. Report the checks. Only the clean header is for upload.
Name the pattern and palette or brand colors and explain why they fit the account.
Explain that the overlay shows our conservative margins and illustrative avatar position.
Actual cropping and overlap can vary.
