---
name: tiktok-profile-kit
description: Draft TikTok username ideas, nicknames, bios and a website line for a new or existing profile. Deliver at least eight handle candidates and three name and bio pairs in profile.md and profile.json with offline checks.
license: MIT. The full text is in LICENSE.txt
compatibility: Node.js 18 or newer. No dependencies or network access.
metadata:
  version: "1.0.0"
  updated: "2027-01-01"
---

# TikTok profile kit

Never sign in, contact TikTok, look up trends, edit an account or publish. Use the
user's language for copy, notes and delivery unless asked otherwise.

1. Identify who runs the account, what visitors find and what to do next. Ask only
   if the identity, subject or a required destination is missing. Omit unknown facts.
   Never invent a credential, result, endorsement or URL.
2. Give at least eight short, memorable usernames without @. Vary the idea and rhythm
   across a name, an action, a subject, an audience and a signature detail. Avoid lists
   that differ only by digits or punctuation. Pair three nicknames with three concise
   bios in order. Try a recognizable name, a viewer's task and a concrete detail.
   Keep each bio useful on its own, ideally one short sentence.
3. Read [the profile rules](references/tiktok-limits.md). In `availability` say this
   offline kit cannot check availability and the user must try candidates in the app.
   In `eligibility` explain both routes to a website and ask them to check for the field.
   In `linkLine` give a short invitation with their exact URL or instructions to leave
   the field empty when none was supplied. Keep any link invitation conditional until
   the Website field is confirmed. A URL in plain bio text does not establish eligibility.

Draft `profile.json` in the output folder. Replace all sample content and translate
both notes. Count UTF-16 code units conservatively because TikTok does not define
“character” on these pages. Omit `bounds` for the defaults of **2–24** for usernames,
**30** at most for nicknames and **80** at most for bios.

- For tighter requests, put only the supplied limits in `bounds` as positive integers.
  For example, handles of 5–14 and bios under 50 use
  `"bounds": {"usernameMin": 5, "usernameMax": 14, "bioMax": 49}`.
  Never widen the username range.
- Only if the buyer says their own Edit profile screen shows a higher bio limit,
  record that exact number and its source. For a reported limit of 100, use
  `"bounds": {"bioMax": 100, "bioMaxSource": "buyer-edit-profile"}`.
  A higher number alone triggers FIX. The checker issues a NOTE for this
  account-specific exception. Omit `bioMaxSource` for limits of 80 or less.

```json
{
  "usernames": ["paperport", "foldhere", "pocket.maps", "walkwithpaper", "themapdesk", "lost_in_ink", "keysideup", "trailfold"],
  "nicknames": ["Paper Port", "Maps for walkers", "The folding desk"],
  "bios": ["Paper maps, one fold at a time.", "Take a folded map on your next walk.", "Keep the map key in view as you fold."],
  "availability": "I cannot check availability offline. Try each username in the app.",
  "eligibility": "A website needs 1,000 or more followers or a Registered Business Account. Check Edit profile.",
  "linkLine": "Leave Website empty for now."
}
```

Run from that folder. Point `SKILL_DIR` at the directory containing this file.

```sh
SKILL_DIR=.agents/skills/tiktok-profile-kit
node "$SKILL_DIR/scripts/check-profile.mjs" --write profile.json
node "$SKILL_DIR/scripts/check-profile.mjs" profile.json
```

The writer fills `counts` and creates `profile.md`. Both files show each count
against its active maximum, by default `n / 24`, `n / 30` and `n / 80` for usernames,
nicknames and bios respectively. The checker recounts both files.
Review each NOTE, resolve every FIX and rerun both after edits until both exit 0.
Hand over both files by relative name. Recommend one handle and one pair with a reason.
Report checks, availability and link conditions. Attribute any higher bio limit
to the buyer's Edit profile screen and ask them to confirm the final text there.
Remind the user of the 30-day username and 7-day nickname intervals and the profile URL change.
