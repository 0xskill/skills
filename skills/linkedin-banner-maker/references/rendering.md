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

## Cover and crop

Use the [verified image specifications](linkedin-limits.md#images). We count
one MB as 1,000,000 bytes. Each PNG must be below 8 MB for personal and at most
3 MB for company. The default order is signal, verse and either tabs with
keywords or mosaic otherwise. A specified layout varies the emphasis. Supply
three distinct `pattern` names in order, even if one layout is locked.
An optional `art` fragment gets its own frame above the personal photo or
to the right of the company copy. See [drawing rules](design.md#optional-drawing). Use a short single-line name and single-line
details. Only the headline wraps. Our personal minimum sizes are 36 px for
the headline and 26 px elsewhere. Company minima are 28 and 22 px.

The dashed rectangle on the first proof bounds the text. Tinted areas are
reserved. Each translucent shape illustrates overlap. All of these coordinates
are our conservative choices in source pixels, measured from the top left.

- Personal, 1584×396. Leave 584 on the left, 88 on the right, 44 above and
  52 below. The [profile example](https://www.linkedin.com/help/linkedin/answer/a547248)
  shows lower-left overlap. We model a larger photo closer to the middle to
  allow for mobile crops, with a circle centered at (312, 380), radius 230.
  LinkedIn gives no fixed overlap dimensions.
- Company, 1512×256. Keep copy inside the central 904×196, leaving 304 on
  each side and 30 above and below. A rounded 212 px square at (46, 146)
  represents possible logo overlap. These dimensions are our estimates. Use few words and avoid the lower right per
  [LinkedIn's Page guidance](https://www.linkedin.com/help/lms/answer/a567368).

## Optional background

Only use the user's own supplied image. Inspect it for unwanted marks, text
or faces. Use a face only if the user supplied that image for this purpose.
Put a correctly oriented PNG or standard JPEG next to the JSON and add
`"photo": "studio.jpg"`. Use a distinct source filename and keep it for reruns.
Both dimensions must meet the chosen canvas size. Our input budget is 30 MB
and 40 megapixels. The image is center-cropped to fill behind an opaque text
panel. Pattern tiles have opaque backing over a photo. Check whether the subject survives the crop.
