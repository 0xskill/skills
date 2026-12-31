---
name: x-content-calendar
description: Plan two weeks of posts for X (Twitter). Use for a posting calendar, a schedule of written tweets or a calendar import. Deliver complete posts with verified weighted counts in calendar.csv, calendar.ics and posts.md.
license: MIT. The full text is in LICENSE.txt
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# X content calendar

Use Node.js 18+ locally. Never sign in, publish, schedule, import events or call X APIs.

1. Read the brief for facts, reader, language, goal, dates and cadence. Follow the
   requested number and days. Fill only unspecified choices with the
   [planning defaults](references/planning.md). Leave unknown times empty. Never
   claim a best hour or invent links, dates of real events, results or quotes.
2. Write `calendar.json` in the output directory. Replace the sample and include one
   row per actual post, including each thread member. Give each slot a distinct job
   and ready-to-paste text. A topic alone is unfinished. Use the target language for
   formats, topics, copy and explanations. Keep each within
   [280 weighted units](references/x-limits.md).
3. Use `YYYY-MM-DD` and optional 24-hour `HH:mm`. Include a top-level IANA `timeZone`
   only when supplied. If any post links out, add a top-level `linkReason` sentence
   explaining which slot needs that URL and why.

```json
{
  "start": "2027-01-04",
  "posts": [
    { "date": "2027-01-04", "time": "", "format": "Tip", "topic": "Print scale", "text": "Printing your map? Choose actual size so the scale bar stays accurate." },
    { "date": "2027-01-11", "format": "Question", "topic": "Folding", "text": "Which side of the map do you keep on the outside when you fold it?" }
  ]
}
```

Run both from the output directory. Set `SKILL_DIR` to this file's folder.

```sh
SKILL_DIR=.agents/skills/x-content-calendar
node "$SKILL_DIR/scripts/build-calendar.mjs" calendar.json
node "$SKILL_DIR/scripts/check-calendar.mjs" calendar.json
```

Edit the JSON and rerun both after any change. Require exit 0 with no `FIX`. Read
`posts.md` against the brief for factual accuracy, sequence, links and repetitions.
The calendar scripts already use the post counter. Do not pass calendar files to
`count-posts.mjs`.

Deliver `calendar.csv`, `calendar.ics` and `posts.md` by relative name. State the date
range, post count, defaults used, time zone and check result. Flag empty times and
their all-day events. Only text inside the Markdown fences is for pasting.
