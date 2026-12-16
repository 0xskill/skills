---
name: youtube-seo-kit
description: Turns a video topic, outline, script or transcript into a paste-ready YouTube Studio metadata pack - a front-loaded title with alternates, a description whose first lines sell the click, chapter timestamps taken from real timings, links and disclosure blocks, 2-3 hashtags, a tag list, a pinned comment and a keyword cluster - then checks it with a bundled script against YouTube's official limits (100-character title, 5,000-character description, 500-character tag list, chapter rules, 60-hashtag cap). Use it whenever someone is about to upload, publish or re-optimize a YouTube video and asks for a title, description, tags, timestamps, chapters, hashtags, keywords or YouTube SEO, even if they only paste a transcript and say "help me publish this".
license: Proprietary. Licensed under the 0xskill terms at https://0xskill.com/terms
metadata:
  version: "1.0.0"
  updated: "2026-11-11"
---

# YouTube SEO Kit

Build the metadata a creator pastes into YouTube Studio when uploading a long-form video (or re-optimizing an old one), and prove it fits YouTube's limits before they paste it.

The pack has to work for two readers at once: a person scanning a feed or search page (who sees a thumbnail, part of a title and maybe two lines of description) and YouTube's systems (which read the title, description, captions and how viewers respond). YouTube says the title, thumbnail and description matter far more than tags, so spend the effort there.

Write the pack in the language the user writes in. The bundled files are in English; the output is not.

## What you need from the user

Work with what is given; ask only for what blocks a correct result.

| Input | Why it matters | If missing |
| --- | --- | --- |
| Topic, script, outline or transcript | Source of truth for what the video actually delivers | Ask; a title for a video you know nothing about will be generic |
| Timings (a transcript with timestamps, an edit list, or "chapter X starts at 4:10") | Chapters must match the real video | Give chapter titles with `[time?]` placeholders, or estimated times clearly marked "estimate - check against your edit". Never present invented times as real |
| Who the video is for, channel niche | Picks the words viewers actually search | Infer from the content and say what you assumed |
| Video length | Checks the last chapter is at least 10 s long | Optional |
| Links to include, sponsor or affiliate details | Links block and disclosure | Leave a clearly marked slot |

Never fetch anything from YouTube or keyword tools yourself. If the user wants search data, tell them where to look (YouTube Analytics → Research tab, or YouTube search suggestions they type themselves) and work with what they paste back.

## Workflow

### 1. Extract what the video really promises

Read the source and write down, for yourself: the single outcome a viewer gets, the viewer it is for, the 3-6 concrete things shown or explained (with timestamps if available), and anything surprising (a number, a mistake, a result). Titles and descriptions that are specific to this video beat generic ones; these notes are where the specifics come from.

### 2. Build the keyword cluster

YouTube's own advice is to pick 1-2 main words that describe the video and use them in both the title and the description. Build a small cluster around them:

- **Primary keyword**: the phrase a viewer would type to find exactly this video (2-4 words, plain language, e.g. "sourdough starter", not "fermentation journey").
- **Secondary phrases** (3-6): the same intent worded differently, a narrower version ("sourdough starter not rising"), the viewer's problem phrased as a question.
- **Misspellings / variants** (0-3): only if people really misspell it ("sour dough"). This is the one job YouTube says tags are good for.
- **Entities**: product names, tools, places, people actually in the video.

Do not attach search volumes or difficulty scores; you do not have them and YouTube does not publish them. Mark the cluster "unverified - check in YouTube Analytics → Research" so the user knows the next step. See `references/keyword-cluster.md` for the method and examples.

### 3. Write titles

Write one recommended title and 4-5 alternates, each from a different angle (outcome, mistake/problem, curiosity, number/list, comparison, story). For each title:

- Put the primary keyword or the hook in the first ~50-60 characters; YouTube says viewers may only see part of the title.
- Stay under 100 characters (hard limit) and avoid `<` `>`.
- Be accurate: the opening 30 seconds must deliver what the title promises. YouTube measures that ("Intro" retention) and prohibits misleading titles.
- Limit ALL CAPS and emoji to one emphasis at most.
- Make it read like a person talking, not a keyword list ("Sourdough Starter From Scratch | Starter | Sourdough 2026" is the counter-example).

Pair the title with a thumbnail idea in one line (the thumbnail text should add to the title, not repeat it).

### 4. Write the description

Use this order; it matches what viewers see first and what YouTube recommends.

```
[Line 1-2: what the viewer gets, in plain words, with the primary keyword once. This is what shows before "more".]

[2-4 short lines or a short paragraph: who it is for, what is covered, one specific detail or result. Secondary phrases appear naturally, never as a list.]

[Chapters]
00:00 [Chapter title]
...

[Resources / links mentioned in the video, each with a short label]
[Related playlist or next video]

[Disclosure, only if relevant: affiliate links / sponsor]

#hashtag1 #hashtag2 #hashtag3
```

Rules that keep it clean:

- **Chapters**: first timestamp `00:00`, at least three, ascending, each at least 10 seconds; start each line with the timestamp. Chapter titles are mini-titles: specific, scannable, 2-6 words, with keywords where natural ("Feeding ratio 1:1:1", not "Part 2").
- **Hashtags**: 2-3, relevant, at the very end. YouTube shows up to three of them by the title and ignores all hashtags if there are more than 60.
- **No keyword dumps**: a "Tags: ..." line or a block of comma-separated keywords in the description breaks YouTube's spam policy. Keywords belong in sentences.
- **Paid promotion**: if the video has a sponsor or branded content, add a disclosure line and remind the user to tick the paid-promotion declaration in YouTube Studio (it does not replace their legal obligations).

### 5. Tags, pinned comment

- **Tags**: 5-15 tags: the primary keyword, the secondary phrases, misspellings, entities. No `#`, no commas inside a tag, whole list within 500 characters as YouTube counts it (commas count, and a tag with a space counts 2 extra for quotes). Tell the user honestly that tags play a minimal role.
- **Pinned comment**: one or two sentences that invite a specific reply (a choice, a result, a question only viewers can answer) and, if useful, the one link that matters. Avoid "Like and subscribe!" alone; it gives nobody a reason to reply.

### 6. Check, then fix

Write the pack to `metadata.json` (fields in `scripts/check-metadata.mjs --help`) and run:

```sh
node scripts/check-metadata.mjs metadata.json
```

Fix every ERROR and rerun until it reports 0 errors. Fix WARN lines unless there is a reason not to (say the reason in the notes). The script also prints the tags as the comma-separated string to paste into the Studio tags field. Node 18+ is the only requirement; if Node is not available, run the same checks by hand from `references/youtube-limits.md` and say so.

### 7. Deliver

Write `youtube-metadata.md` (and keep `metadata.json` next to it) with the sections in the order they are pasted in YouTube Studio, each copy-ready in its own code block:

```markdown
# YouTube metadata: [video working title]

## Title
[recommended title]  ← [n]/100

## Description
[full description in a code block]

## Tags
[comma-separated string from the checker]  ← [n]/500

## Pinned comment
[text]

## Alternate titles (for Test & compare)
| # | Angle | Title | Chars |

## Keyword cluster (unverified)
Primary / secondary / variants / entities

## Thumbnail pairing
[one line per recommended title]

## Checks
[checker summary: 0 errors, warnings explained]

## Next steps
```

"Next steps" is short: paste order in Studio, run a Test & compare with the top 2-3 titles (desktop Studio, long-form only, winner chosen by watch time, can take up to two weeks), and check the Intro retention moment after a few days to see whether the opening matches the title.

## Quality bar

Before delivering, confirm:

- Every claim in the title and description is something the video actually contains.
- The primary keyword appears in the title and in the first two lines of the description, worded naturally.
- Chapter times come from the user's timings (or are clearly marked as estimates/placeholders).
- The checker reports 0 errors, and the pasted tag string is the one it printed.
- Nothing in the pack says a rule YouTube does not publish (visible title length, ideal tag count, search volumes).

## References

- `references/youtube-limits.md`: every limit and rule with its official source and check date. Read it when a user asks "what is the limit for ...", or when the checker flags something you need to explain.
- `references/keyword-cluster.md`: how to build the keyword cluster from the content alone, and how the user can validate it.
- `references/examples.md`: strong vs weak titles, openings, chapter lists and pinned comments, with the reason each works or fails.
