# Writing checklist

These are editorial choices. The platform limits are in [X limits](x-limits.md).

## Before drafting

- Identify what the reader should know or do after reading. If the request just shares news,
  finish with the news. Don't add a request to like, follow or reply.
- Keep a short list of required facts from the source. Preserve names, handles, dates, units,
  URLs, attribution and qualifying words such as “planned” or “in beta”. Check them again
  after shortening. Omit unsupported comparisons, performance claims and testimonials.
- Match any supplied voice sample in sentence length and vocabulary. Use the speaker's point
  of view only when the source identifies them. Don't turn a paraphrase into a quotation.

## Single post

Write three independent choices. Each must make sense if the other two disappear. Put the
same required facts and action in all three. Use different reasons to start reading.

| Option | First sentence | What follows |
| --- | --- | --- |
| A | State what changed and for whom. | Give the next action or a concrete condition. |
| B | Start with a task or question the reader actually faces. | Answer it in this post using the supplied change. |
| C | Lead with a detail such as a command, an object or a specific constraint. | Show how it connects to the announcement or takeaway. |

If the source is thin, use a direct invitation for C instead of inventing a detail. Compare
the first sentences side by side. If they differ only in punctuation, synonyms, emoji or
length, change what the reader learns first. No option may depend on a reply for context.

## Thread

1. Write the central point in one sentence. Put it in the opener with the subject and a
   consequence or useful detail. Hide the rest, the URL and the numbering. Can a reader
   still say what happened or what to do? Answer any opening question before the post ends.
2. Map each remaining source point to one reply. Keep prerequisites before instructions and
   a caveat with the claim it qualifies. Start a new post at a change of idea. Never cut a
   sentence across two posts. Merge replies that only repeat the opener.
3. Close with the practical next step, a specific question requested by the user, or the last
   substantive point. Check each reply against the source and remove filler added for length.
4. Set `index` to the array position starting at 1. The script puts `n/N` headings outside the
   copy. Only if the user wants visible numbering, start each `text` with its actual `n/N `
   prefix, including the space. Recheck totals and counts after reordering or splitting.

## Where a link belongs

- Keep the user's exact destination, including its query string. A URL in background reading
  need not be promoted. If no link is intended, don't add one. If a required URL is missing,
  ask for it. Use a plain URL separated from prose by whitespace. Avoid Markdown link syntax.
- **Single** — put the destination after the relevant action in each alternative so the reader
  can act on whichever version is chosen.
- **Thread** — by default put the destination once in the closing post, after a line naming
  what the reader will find there. Readers get the explanation before deciding to leave.
  Put a source beside the claim it documents if readers need it there, or follow an explicit
  placement request. Check that the first post still works with the URL hidden.
- In `linkReason`, name the actual position and its benefit to this reader. For example,
  “The template follows the last step so readers know what to fill in before opening it.”
  Keep this note in the user's language. Don't promise a ranking or reach effect.

## Final read

Copy just the fenced text mentally. Remove editing labels, unresolved references like
“see above” in the opener, and claims that require an unseen attachment. For excess length,
cut repeated setup and modifiers first. Preserve constraints, credits and the requested action.
Compare `hasLink` against the intended destinations, especially for bare domains and filenames.
