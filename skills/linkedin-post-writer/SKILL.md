---
name: linkedin-post-writer
description: Turn an idea, an experience, a draft or supplied notes into three distinct LinkedIn feed posts. Use for a personal or company update, a launch or a practical lesson. Deliver pasteable posts.md and matching posts.json with checked counts, plus plain alternatives to any requested Unicode emphasis.
license: MIT. The full text is in LICENSE.txt
compatibility: Node.js 18 or newer. Works offline with the standard library.
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# LinkedIn post writer

Stay offline. Never log in, use LinkedIn APIs, fetch posts or profiles, schedule or
post for anyone. Work only with material the user supplied. The [User Agreement
§8.2](https://www.linkedin.com/legal/user-agreement) prohibits “bots or other
unauthorized automated methods” including for posting.

1. Identify the point, speaker, reader, tone, required facts and desired next step.
   Ask only for essentials missing from the brief. If you can't ask, finish using
   specific square-bracket gaps like `[client name]`. Omit optional unknowns. Never
   invent a number, result, client, quote or URL. Use the user's language for copy,
   headings, notes and handoff unless requested otherwise.
2. Follow [the writing guide](references/writing.md). Write **three** self-contained
   choices with different arguments. Use plain text. For optional tags, end with
   a separate line of space-separated #words. Check [limits](references/linkedin-limits.md).
3. In the output folder create UTF-8 `posts.json`. Replace the example, translate
   `before` and label each angle outside the copy. Include all line breaks and
   hashtags in `text`. Never type the counts.

```json
{
  "before": "Fill in before posting",
  "posts": [
    {
      "angle": "What changed",
      "text": "The repair table has moved to the courtyard. Bring your bicycle there on [day]."
    },
    {
      "angle": "Finding the table",
      "text": "Looking for bicycle repairs on [day]? Head straight to the courtyard. That's where the table is now."
    },
    {
      "angle": "Invitation",
      "text": "Bring your bicycle along on [day]. Join us at the repair table in its new spot, the courtyard.\n\n#BikeRepair"
    }
  ]
}
```

**Only on request**, use [the formatter instructions](references/writing.md#optional-emphasis)
on one or two short phrases. Add a localized top-level `"plainLabel": "Plain text"`
and put the converted phrases in `text`. The checker adds the ordinary version.

Run from the output folder. Set `SKILL_DIR` to the installation containing this file.

```sh
SKILL_DIR=.agents/skills/linkedin-post-writer
node "$SKILL_DIR/scripts/check-posts.mjs" --write posts.json
node "$SKILL_DIR/scripts/check-posts.mjs" posts.json
```

The first run writes `posts.md` and fills counts and the missing-facts list in JSON.
The second checks both files. Each count uses the larger of code points and UTF-16
units out of 3,000. After any edit change the source text in JSON, rerun both, fix
every FIX, review every NOTE and require two zero exits. Read the final copy against
the source, including both versions of any styled phrase.

Deliver both files by relative name. Recommend one angle with a reason. List gaps,
remaining notes and the check result. Explain the screen reader and search risks
if styled. Paste only the text inside a chosen fence. Recheck in the composer after
filling gaps or selecting mentions.
