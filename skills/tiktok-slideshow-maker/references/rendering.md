# Rendering and inspection

The install command in SKILL.md places @resvg/resvg-js 2.6.2 (MPL-2.0), fontkit
2.0.4 (MIT) and jpeg-js 0.4.4 (BSD-3-Clause) in .slide-render in the working
directory. Exclude that directory and .npm-cache from delivery. No dependency or
font is bundled. Work on the same machine for both commands.

## Fonts

- macOS — Arial Bold, Hiragino Sans GB W6, Hiragino Sans W6, Apple SD Gothic Neo
  Bold and Apple Color Emoji, subject to the [system and font licences](https://www.apple.com/legal/sla/).
- Windows — Arial Bold, Microsoft YaHei, Yu Gothic, Malgun Gothic and Segoe UI
  Symbol, subject to the [Windows font terms](https://learn.microsoft.com/en-us/typography/fonts/font-faq).
- Linux — DejaVu Sans and Sans Bold ([Bitstream Vera and Arev terms, DejaVu
  changes in the public domain](https://dejavu-fonts.github.io/License.html))
  and [Noto Sans CJK Bold](https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/LICENSE)
  (SIL OFL 1.1) in Debian's standard system directories.

Latin and CJK text uses measured glyph outlines with overhang included. Emoji need
a complete glyph for the grapheme, either an outline or a supported Apple PNG.
Coverage varies across machines. Missing characters stop rendering. For joined or
bidirectional scripts, check shaping and reading order especially carefully.

## Checks

The renderer wraps within separate boxes, then reduces type to a floor of 44 px for
copy, 96 px for the featured number and 30 px for the running label and page count.
Shorten the label or split dense content if necessary. Body and accent contrast of
4.5:1 is our own threshold. Choose a darker or lighter permitted shade if needed.
If the brief requires exact colors that fail, explain the conflict before changing them.

The checker rasterizes the text layer alone and scans its alpha channel against our
reserved margins. It reads PNG signatures and dimensions, checks the page inventory
and compares both formats, both previews and the caption to a fresh render. A changed
page count can leave old images behind. Regenerate into an empty folder in that case.
On the preview, the tinted bands are reserved and the dashed line bounds the text area.
The count lines in caption.md use the API fields described in [TikTok limits](tiktok-limits.md).
