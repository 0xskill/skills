# Local rendering

Run the npm command in SKILL.md from the working directory above the delivery folder. It needs network access
for installation only. Both scripts resolve @resvg/resvg-js 2.6.2 (MPL-2.0) and
fontkit 2.0.4 (MIT) from `.linkedin-render` there. Leave it and `.npm-cache` out
of delivery. Each command accepts `--self-test` instead of a JSON path. Run the
checks on the same system with the same fonts and dependencies.

## Type and color

No font or library ships with the package. It uses installed fonts.

- macOS uses Arial Bold, Georgia Bold, Hiragino Sans GB W6, Hiragino Sans W6,
  Apple SD Gothic Neo Bold and Apple Color Emoji under the applicable
  [system and font licenses](https://www.apple.com/legal/sla/).
- Windows uses Arial Bold, Georgia Bold, Microsoft YaHei, Yu Gothic, Malgun Gothic
  and Segoe UI Symbol under the applicable
  [Windows font terms](https://learn.microsoft.com/en-us/typography/fonts/font-faq).
- Linux looks in Debian system font directories for
  [DejaVu Sans and Serif](https://dejavu-fonts.github.io/License.html)
  (Bitstream Vera and Arev terms, public-domain DejaVu changes) and
  [Noto Sans CJK Bold](https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/LICENSE)
  (SIL OFL 1.1).

Glyph outlines include overhangs. The renderer measures each line, wraps at
word or grapheme boundaries and reduces type to a floor. Use `\n` to guide
breaks in multiline fields. Missing glyphs cause FIX. Check CJK word breaks
and regional glyph forms visually. Emoji require a complete supported glyph.
Joined and bidirectional scripts need special review. Never substitute boxes
or drop required characters. Restore a missing system font or agree on new copy.

Choose `pattern` and `colors` from [design](design.md). Both are required.
Use a named palette or exactly `background`, `text` and `accent` in #RRGGBB.
Our minimum is 4.5:1 for both inks against the background, also valid for
reversed text. If a required combination fails, report the ratio before
changing any locked shade. The checker compares PNG headers and entire files
with a fresh render and scans isolated text pixels against reserved margins.

## Pages

Use [page recipes](layouts.md) for all fields and [design](design.md) for
patterns, colors and the clipped shape grammar. Split dense pages and use an
empty `carousel/` when reducing the page count to avoid leftover PNGs.

- The deck needs 2–300 pages. Our minimum for main copy is 48 px, about
  16 px at a display width of 360 px. Step values and statistics stop at 96 px.
  Keep step values and the credit on one line. Header and link minimum is 30 px.
- Checks stop at 42 px, details at 34 px and source lines at 36 px. Table,
  tree and code text stop at 34 px. Code and tree captions stop at 40 px.
  Review these at phone size. Shorten dense fields or split the page.
- Code and file trees require a local monospaced face. The renderer looks for
  Menlo Regular in `/System/Library/Fonts/Menlo.ttc` on macOS, Consolas in
  `%SystemRoot%\Fonts\consola.ttf` on Windows and DejaVu Sans Mono in
  `/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf` on Linux. Missing
  fonts cause FIX. Spaces use one cell and CJK outlines use two.
- Markup in headings, prose, title and post is stripped before measurement,
  transcript generation and counting. The transcript preserves literal code,
  indentation, tree structure, table rows, checklist marks and full URLs.

## PDF links

[LinkedIn's document guide](https://www.linkedin.com/help/linkedin/answer/a519831)
says “Please ensure that the PDFs you upload have secure hyperlinks.”
Our policy accepts only `https://` for a page's optional `url`. The bar is
part of the PNG. The PDF adds a Link annotation over that same rectangle.
The checker reads each URI back, compares it with the page's JSON address
and checks the rectangle. Open the PDF and confirm the destination. Link
behavior in LinkedIn previews can vary.

## Document and post

[LinkedIn's document requirements](linkedin-limits.md#document-posts-often-called-carousels)
include uniform PDF page size, up to 300 pages and 100 MB. We use 100,000,000
bytes. LinkedIn gives no organic page dimensions in those sources. Our PDF
uses one full-page RGB image per page, compressed with Node's zlib. Each
MediaBox uses one point per pixel. The checker reads this writer's PDF page
tree, dimensions and image sizes, then compares the entire file with a rebuild.
This check targets the original output. Run it again after regenerating files.

The rasterized page content has no selectable or screen-reader text. The last block in
`post.md` includes every page's text in order for the post or comments.
Its length is separate from the supplied post. If adding it to the body,
update `post` and rerun both commands before pasting. The checker rebuilds
the Markdown, counting LF-normalized Unicode code points and UTF-16 units
including spaces and URLs. Both counts must fit the [3,000-character post
limit](linkedin-limits.md#feed-posts). Use a nonempty, concise document title.
No verified numeric ceiling was found for it. Confirm both fields at upload.
