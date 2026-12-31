// X's v3 weights in whole units. Sources and assumptions are in references/x-limits.md.
import { findUrls } from "./urls.mjs";

export const STANDARD_LIMIT = 280;
const URL_WEIGHT = 23;

function weight(code) {
  if (code <= 0x10ff ||
      (code >= 0x2000 && code <= 0x200d) ||
      (code >= 0x2010 && code <= 0x201f) ||
      (code >= 0x2032 && code <= 0x2037)) return 1;
  return 2;
}

// Match sequences before individual code points. Ordinary graphemes can still
// contain multiple weighted code points after NFC, so don't count grapheme clusters.
const pictograph = String.raw`\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?`;
const units = new RegExp([
  String.raw`[0-9#*]\uFE0F?\u20E3`,
  String.raw`\p{Regional_Indicator}{2}`,
  String.raw`\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}`,
  String.raw`${pictograph}(?:\u200D${pictograph})*`,
  ".",
].join("|"), "gsu");

function textWeight(text) {
  let count = 0;
  for (const [unit] of text.matchAll(units)) {
    const code = unit.codePointAt(0);
    count += unit.length > 1 ? 2 : weight(code);
  }
  return count;
}

export function measurePost(input) {
  const text = input.normalize("NFC");
  const links = [];
  const parts = [];
  let cursor = 0;
  for (const { start, end } of findUrls(text)) {
    parts.push(text.slice(cursor, start));
    links.push(text.slice(start, end));
    cursor = end;
  }
  parts.push(text.slice(cursor));
  const count = parts.reduce((sum, part) => sum + textWeight(part), links.length * URL_WEIGHT);
  return { count, links, prose: parts.join(" ") };
}
