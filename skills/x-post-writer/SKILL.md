---
name: x-post-writer
description: Write or rewrite posts for X (Twitter). Use for a tweet, a launch announcement on X, a short update, or an article turned into a thread. Deliver three distinct options for a single post or one complete thread in posts.md and posts.json with checked weighted counts.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# X post writer

Work locally with Node.js 18 or newer. Never sign in, publish, schedule or call X APIs.

## Choose the copy

1. Read the request and supplied material for the subject, facts, reader, voice, language,
   desired action and URLs. Use the requested language or the user's language. Ask only if
   the subject, source or a required fact or destination is missing and cannot be inferred.
   Omit optional details you don't know. Never invent a result, quote, date or link.
2. Default to **single** for one message. Use **thread** for a requested series or a long
   source with several points to keep. Respect an explicit format and length.
3. Follow [the writing checklist](references/writing.md) for the chosen format. Write three
   alternatives with different leads or one ordered thread. Read the opener in isolation.
   Keep every claim traceable to the brief. Remove placeholders, local paths and drafting notes.

## Write and check both files

In the user's output directory, draft `posts.json` in UTF-8. Replace every sample string.
Use consecutive integer indices from 1. For a thread, set `"mode": "thread"` and replace the
three alternatives with the full sequence. If any post links out, add a top-level
`linkReason` sentence explaining the placement, in the language of the posts. Keep it
outside the post text.

```json
{
  "mode": "single",
  "posts": [
    { "index": 1, "text": "News first" },
    { "index": 2, "text": "Reader's task first" },
    { "index": 3, "text": "Concrete detail first" }
  ]
}
```

The default is 280 weighted units per post. Only for an explicit request for subscription
long posts, read [X limits](references/x-limits.md) and set top-level `"limit": 25000`.
Never raise the limit to clear a failure.

Run both commands **from the output directory**. Adjust `SKILL_DIR` to the directory
containing this SKILL.md if it differs from the project install below.

```sh
SKILL_DIR=.agents/skills/x-post-writer
node "$SKILL_DIR/scripts/count-posts.mjs" --write posts.json
node "$SKILL_DIR/scripts/count-posts.mjs" posts.json
```

The first command writes `posts.md` and fills `limit`, `count` and `hasLink` in `posts.json`.
The second recounts and compares both files. Edit the JSON text and rerun both after any
change. Resolve every `FIX`, review each `NOTE` and require exit 0 from both. Never estimate
counts or claim a check you couldn't run.

Hand over both files by relative name. Say which option you recommend and why, or how many
posts are in the thread. Explain any link placement and retained notes. Report the check
result. Only the text inside each Markdown code block is meant to be pasted.
