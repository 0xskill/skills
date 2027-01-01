---
name: linkedin-profile-kit
description: Write or refresh LinkedIn profile or company Page copy from a résumé, current wording or a short introduction. Deliver profile.md and profile.json with five headlines or taglines, short and full About versions, and offline checks. Include one Experience rewrite and five public URL options for a person, or check the Page name for an organization.
license: MIT. The full text is in LICENSE.txt
compatibility: Node.js 18 or newer. No dependencies, account access or network required.
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# LinkedIn profile kit

Work offline on supplied material only. Never sign in, fetch posts or profiles,
call LinkedIn APIs, update accounts or post on anyone's behalf. See [User Agreement
§8.2](https://www.linkedin.com/legal/user-agreement) on “bots or other unauthorized
automated methods”.

1. Choose `personal` for a person and `company` for a company, shop, brand or product
   Page. A founder writing about their own work gets a personal profile. Identify
   the reader, subject, work and requested focus. Ask only about missing essentials.
   If you can't ask, finish using specific gaps such as `[job title]`. Omit optional
   unknowns. Never invent an employer, role, degree, tenure, result, number, customer
   or award.
2. Follow [the field guide](references/writing.md) and [verified limits](references/linkedin-limits.md).
   Write copy, labels, cautions and the handoff in the user's language unless asked
   otherwise. Draft UTF-8 `profile.json` in the output folder using **one** shape below.
   Replace all sample strings. Keep keys in English. Translate `before`, `unverified`,
   `labels` and the availability warning. Leave all counts to the script.

## Personal

Use the specified role or the most recent one. Keep the title exact. Give five
distinct suffixes for `linkedin.com/in/` in `urls`, excluding the prefix.

```json
{
  "kind": "personal",
  "before": "Complete before saving",
  "unverified": "limit unconfirmed",
  "labels": {
    "headlines": "Headlines",
    "about": "About, short then full",
    "position": "Position",
    "experience": "Experience",
    "urls": "Public URL endings"
  },
  "headlines": [
    "Map illustrator",
    "Walking maps in ink",
    "I draw the waterfront",
    "Maps for walkers",
    "From a riverside walk to a paper map"
  ],
  "about": [
    "I draw walking maps.",
    "I illustrate the waterfront in ink. My paper maps follow walking routes along the river."
  ],
  "position": "Map illustrator",
  "experience": "Drew riverside walking routes in ink for paper maps.",
  "urls": ["rivermaps", "inkroutes", "waterfrontmaps", "drawthewalk", "walksonpaper"],
  "availability": "I can't check availability offline. Try these endings in LinkedIn public profile settings."
}
```

## Company

Keep the supplied name intact. Use just these fields for the Page.

```json
{
  "kind": "company",
  "before": "Complete before saving",
  "unverified": "limit unconfirmed",
  "labels": { "name": "Page name", "taglines": "Taglines", "about": "About, short then full" },
  "name": "River Ink",
  "taglines": [
    "Paper maps for walkers",
    "Follow the river",
    "Waterfront routes in ink",
    "We draw the river path",
    "Take a map on your next walk"
  ],
  "about": [
    "We draw walking maps.",
    "River Ink makes paper maps of waterfront walks. We trace the river paths in ink."
  ]
}
```

## Generate and verify

Run in the output folder with `SKILL_DIR` pointing to this file's directory.

```sh
SKILL_DIR=.agents/skills/linkedin-profile-kit
node "$SKILL_DIR/scripts/check-profile.mjs" --write profile.json
node "$SKILL_DIR/scripts/check-profile.mjs" profile.json
```

The writer generates `profile.md`, records gaps and adds `counts` to the JSON.
Each field shows the larger of code points and UTF-16 units over the verified
maximum or the translated `unverified` label. The read-only run compares both files.
Edit JSON and rerun both until both exit 0. Resolve every FIX and review every NOTE.

Read the result against the source. Deliver both files by relative name. Recommend
one headline or tagline and one About with reasons. Report checks, missing facts
and any unverified limits. Copy only fenced text and recheck after filling gaps.
For people, explain availability, where to try the suffixes and the change interval.
For companies, explain the name check and any Page creation length reminder.
