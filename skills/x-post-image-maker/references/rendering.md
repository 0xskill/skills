# Local PNG rendering

Use Node.js 18+ with full ICU. In the output directory install
`@resvg/resvg-js@2.6.2` (MPL-2.0) and `fontkit@2.0.4` (MIT) under `.x-render`.
Keep this dependency directory out of the handoff. No browser is used.
Recheck in the same environment. The checker reads each PNG header, then compares
the entire file with a fresh render from the spec.

The script uses installed fonts. No font or third-party library is shipped here.

- macOS uses Arial, Georgia, Menlo, Hiragino Sans GB, Hiragino Sans, Apple SD Gothic Neo
  and Apple Color Emoji under the applicable [macOS and font licences](https://www.apple.com/legal/sla/).
- Windows looks for Arial, Georgia, Consolas, Microsoft YaHei, Yu Gothic, Malgun Gothic
  and Segoe UI Symbol under the applicable [Windows font terms](https://learn.microsoft.com/en-us/typography/fonts/font-faq).
- Linux looks for [DejaVu Sans, Serif and Sans Mono](https://dejavu-fonts.github.io/License.html)
  (Bitstream Vera and Arev terms, public-domain DejaVu changes) and
  [Noto Sans CJK](https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/LICENSE)
  (SIL OFL 1.1) in the Debian system font directories.

The renderer measures outlines by grapheme and draws them in separate lines. It targets
Latin and CJK. Review other scripts carefully, especially those needing joined letters
or bidirectional layout. Emoji need a supported single glyph for the whole sequence.
Apple Color Emoji can provide PNG glyphs. Other systems may have only monochrome symbols.
On a missing glyph, restore the appropriate system font or agree on alternate wording.
Never drop required characters, substitute boxes or claim the PNG passed without inspection.
