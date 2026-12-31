---
name: tiktok-caption-hashtag-kit
description: Write three distinct TikTok video captions with relevant hashtags and a search phrase for each. Use when someone describes a clip, supplies a script or wants to improve a caption. Deliver checked captions.md and captions.json.
license: MIT. The full text is in LICENSE.txt
compatibility: Node.js 18 or newer. No dependencies or network access.
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# TikTok captions and hashtags

Work offline. Never log in, call TikTok, publish or look up trends. Write every heading,
explanation and line of copy in the user's language unless they request another.

1. Find the clip's subject, a concrete detail, audience, tone and next step. Ask only
   for a missing subject or essential fact. Use only supplied handles, claims and links.
   Stay with this one video. Skip invented results, search volumes, popularity and reach.
2. Write three independent options. Try the viewer's question, a revealing detail and
   an action they can try. Give each a different point, even with all tags removed.
   Put the search phrase naturally in the opening line, then add context in the body.
   For a supplied target set `source` to `buyer` and credit the user in `origin`.
   Otherwise set it to `guess` and say in `origin` that the phrase is your guess without
   search-volume data. A topic alone doesn't count as a supplied search phrase.
3. Add only relevant tags. Keep each #word intact, with no punctuation or spaces inside.
   Separate any @mention with spaces or newlines. See [sources and scope](references/tiktok-limits.md).
   Only for an explicit hashtag ceiling add top-level `maxTags` as a positive integer.

Create `captions.json` in the output folder. Replace this example and expand the
array to **three** entries. Keep explanations outside the pasteable lines.

```json
{
  "captions": [
    {
      "angle": "The missing corner",
      "query": "fold a map",
      "source": "guess",
      "origin": "My guess, without search-volume data.",
      "firstLine": "Can you fold a map and keep the key in sight?",
      "body": "Start at the edge opposite the key.",
      "tags": ["#MapFolding", "#PaperMaps"]
    }
  ]
}
```

Run from that folder. Set `SKILL_DIR` to the folder containing this file.

```sh
SKILL_DIR=.agents/skills/tiktok-caption-hashtag-kit
node "$SKILL_DIR/scripts/check-captions.mjs" --write captions.json
node "$SKILL_DIR/scripts/check-captions.mjs" captions.json
```

The writer joins first line, body and space-separated tags with LF. It fills counts
and writes `captions.md`. The second run checks both files against the **2,200 UTF-16**
video API budget. Edit the JSON and rerun both commands after every change. Resolve
each FIX, review each NOTE and require both exits to be 0.

Deliver both files by relative name. Recommend one option for the clip, explain any
guessed phrase and report the check. Paste only the fenced text. Confirm app limits
and mention permissions there. Never promise a visible cutoff or a ranking.
