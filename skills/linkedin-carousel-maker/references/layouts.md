# Page recipes

Each example is one object in `pages`. Begin with one cover and finish with one closing. Choose middle pages for what the reader needs to see. Use the buyer's facts, numbers, words and URLs in place of these samples.

## Shared choices

- Set the deck's `pattern` and `colors` from [design](design.md). Each page has a progress rule, a pattern mark, optional deck credit and its position in the header.
- Mark short phrases with `{{double braces}}` in a headline, body, list or check item, comparison, quote or source. Markers disappear from the page transcript and from counted title and post text. Keep code, paths, cells, URLs, values and credit literal. Use `highlight` in trees and tables.
- On any page add a supplied `"url":"https://example.org/guide"` to create a visible clickable bar. Leave room below the content. Use one address without spaces or credentials.
- Add one optional `icon` or [custom art](design.md#optional-drawing) per page. Both occupy a dedicated illustration area. Omit them for more headline space on dense pages.
- Icons are `folder`, `file`, `check`, `cross`, `arrow`, `star`, `person`, `chat`, `chart`, `clock`, `link`, `bulb`, `gear`, `search`, `calendar`, `bolt`, `pencil`.

## cover

Choose a `composition` for the headline. `crown` (default) puts a patterned strip above it. `split` puts the illustration beside short copy. `poster` centers a serif headline above an illustration. `base` puts the illustration beside the optional body below a wide headline.

```json
{ "layout": "cover", "composition": "base", "headline": "Where is the {{map key}}?" }
```

## points

Supply 2–4 short strings in order.

```json
{ "layout": "points", "headline": "Find both edges", "items": ["The key", "The opposite edge"] }
```

## step

Use a short single-line step number or supplied label.

```json
{ "layout": "step", "value": "01", "headline": "Start opposite the key", "body": "Fold toward it." }
```

## compare

Give each side of the comparison its own phrase.

```json
{
  "layout": "compare",
  "headline": "Which side faces out?",
  "first": "Inside hides the key.",
  "second": "Outside keeps it visible."
}
```

## code

Supply 1–8 strings, one per source line. Indent with spaces. A blank string may separate lines. Avoid trailing spaces. Long lines wrap visually, so check commands against the transcript. Add a short optional `body` caption.

```json
{ "layout": "code", "headline": "List the files", "lines": ["ls maps/"] }
```

## tree

Give 1–8 distinct relative paths in display order. Start with one root folder. End each folder with a slash and put children directly below their parent. An optional `highlight` counts from 1. A short `body` caption is optional.

```json
{ "layout": "tree", "headline": "Find the key", "rows": ["maps/", "maps/key.svg"], "highlight": 2 }
```

## table

Use 2–5 rows including the header, with 2–4 string cells in each. Use `"highlight":2` for row two or `"highlight":[2,1]` for its first cell. Both indices start at 1. Omit to leave the table plain.

```json
{
  "layout": "table",
  "headline": "Match the symbol",
  "rows": [
    ["Mark", "Meaning"],
    ["Dot", "Stop"]
  ],
  "highlight": [2, 1]
}
```

## checks

Give 1–5 items. Use `ok` true for a check, false for a cross. Add optional `detail` for a short explanation.

```json
{
  "layout": "checks",
  "headline": "Check the fold",
  "items": [
    { "ok": true, "text": "Key visible" },
    { "ok": false, "text": "Key hidden", "detail": "Turn it over." }
  ]
}
```

## quote

Use the buyer's exact quote and supplied source only. Include any needed quotation marks in the string.

```json
{ "layout": "quote", "quote": "Keep the key visible.", "source": "Paper Club" }
```

## stat

Use a buyer-supplied number as a string with its units. Explain its scope in `body`.

```json
{ "layout": "stat", "value": "12", "body": "Maps in the spring collection" }
```

## closing

End with one action or takeaway. Add optional `body` and a supplied `url` as needed.

```json
{ "layout": "closing", "headline": "Try it on your map", "icon": "arrow" }
```
