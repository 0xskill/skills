# Writing three posts from one source

## Find three reasons to read

Write down the supplied facts and circle what every version needs. A planned opening
is still planned. A customer question isn't evidence of a sale. Preserve names, dates,
conditions, credit and exact destinations, including fragments and query strings.
Keep private details out unless cleared for publication. Never put a local path in a file.

| Angle      | Start                                                | Develop                                                                                                               |
| ---------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Experience | A specific event, decision or object from the source | Show what happened next. Stop where the evidence stops.                                                               |
| Lesson     | A choice the reader faces                            | State the trade-off and use the supplied detail that illustrates it. Keep a personal judgment in the speaker's voice. |
| Practice   | Something the reader can do                          | Give the action, what to look for and any constraint. Keep the instructions usable without another post.              |

For a thin announcement try the change, a visitor's question and a direct invitation.
Never manufacture a backstory to fill a slot. Hide the angle labels, tags and URLs.
Compare the middle and ending as well as the first line. If only the hook changed,
rewrite the body. Our checker compares adjacent character pairs after ignoring tags, link
destinations, case and punctuation. A Dice score of 0.70 triggers a NOTE and 0.85
triggers a FIX. This local wording check can miss a paraphrase.
Don't claim anything about feed ranking, optimal times, follower growth or tag volume.

## Read as pasted

- Put the subject and point early. Don't promise a specific preview length. Use
  short paragraphs and blank lines. For a list use only a literal `- ` at line start.
  Remove headings, numbered lists, bullets, bold markers, inline code and Markdown links.
- Put a supplied full URL on its own line near the action. Check spelling and leave
  no spaces inside the URL. For a mention ask the user to choose the person in the
  composer. Plain typed names don't confirm a selection.
- Tags are optional. Use a few specific terms if they help identify the topic.
  Our file convention reserves the last line for tags when present. Start each
  with #, use letters or digits with their combining marks, and separate tags with
  spaces. Avoid punctuation, spaces inside a tag and case variants of the same tag.
- Use one short `[description of the missing fact]` per gap. The checker lists them
  above the copy. Remove unnecessary gaps, then verify the actual claims by hand.

## Optional emphasis

Default to ordinary text. Our caution for the user: these are mathematical symbols
substituted for letters, not font styling. A screen reader may skip them or spell
them out. LinkedIn search may miss the words. These are our usability concerns.
Always explain both and provide plain text alongside the styled copy.

Run on just the requested phrase, then replace only that occurrence in the draft.

```sh
SKILL_DIR=.agents/skills/linkedin-post-writer
node "$SKILL_DIR/scripts/format-text.mjs" --bold "Open studio"
node "$SKILL_DIR/scripts/format-text.mjs" --plain "𝐎𝐩𝐞𝐧 𝐬𝐭𝐮𝐝𝐢𝐨"
```

Use `--bold`, `--italic`, `--bold-italic` or `--monospace` for ASCII A–Z and a–z.
Only bold and monospace convert 0–9. Punctuation, non-Latin letters, accented
letters outside ASCII, emoji and other unsupported characters stay as supplied.
`--plain` reverses just the supported mathematical characters, including italic ℎ.
Avoid changing math, names, URLs, mentions, tags and placeholders. If nothing
converts, explain why and keep plain copy. Rebuild and verify both files after
conversion. A new symbol can occupy two UTF-16 units in place of one.
