import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dependency } from "./fonts.mjs";
import { output } from "./files.mjs";

export function raster(width, height, body) {
  const { Resvg } = dependency("@resvg/resvg-js", "2.6.2");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}">${body}</svg>`;
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render();
}

export function png(dir, name, width, height, body, write) {
  if (!write) {
    const bytes = readFileSync(join(dir, name));
    if (
      bytes.length < 33 ||
      bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) !== width ||
      bytes.readUInt32BE(20) !== height
    ) {
      throw new Error(`${name} must be a ${width}x${height} PNG`);
    }
  }
  const image = raster(width, height, body);
  const data = image.asPng();
  output(dir, name, data, write);
  return { bytes: data.length, image };
}

export function rect(x, y, w, h, fill, r = 0) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
}

const western = /[\p{Script=Latin}\p{N}'’_./:@#%?&=-]/u;
const closing = /^[,.!?;:、。？！；：，）】』」》”’…]/u;
const opening = /[(（《「『【“‘]$/u;

function wrap(chars, capacity) {
  const lines = [];
  let start = 0;
  while (start < chars.length) {
    const row = [];
    let width = 0,
      lastBreak = 0;
    for (let i = start; i < chars.length && chars[i].char !== "\n"; i++) {
      const glyph = chars[i];
      const prev = row.at(-1)?.char;
      if (
        prev &&
        !glyph.joinPrevious &&
        !opening.test(prev) &&
        !closing.test(glyph.char) &&
        !(western.test(prev) && western.test(glyph.char))
      )
        lastBreak = row.length;
      if (width + glyph.advance > capacity) {
        if (!row.length) return null;
        if (lastBreak) row.length = lastBreak;
        else if (glyph.joinPrevious || closing.test(glyph.char) || opening.test(prev)) return null;
        break;
      }
      row.push(glyph);
      width += glyph.advance;
    }
    start += row.length;
    while (chars[start]?.char === " ") start++;
    if (chars[start]?.char === "\n") start++;
    while (row.at(-1)?.char === " ") row.pop();
    lines.push(row);
  }
  return lines;
}

function measure(chars, size, width) {
  const rows = wrap(chars, (width - 4) / size);
  if (!rows) return null;
  let height = 0;
  const lines = rows.map((row) => {
    const top = Math.max(0.72, ...row.map((g) => g.top ?? 0));
    const bottom = Math.max(0.09, ...row.map((g) => g.bottom ?? 0));
    const baseline = height + top;
    height += top + bottom + 0.23;
    return { baseline, row, width: row.reduce((n, g) => n + g.advance, 0) };
  });
  return { height: (height - 0.23) * size, lines };
}

function typeset({ height, lines }, size, [x, y, w, h], color, centered) {
  const origin = y + (h - height) / 2;
  const svg = lines.map(({ baseline, row, width }) => {
    const left = centered ? x + (w - width * size) / 2 : x + 2;
    let pen = 0;
    const ink = row.map((g) => {
      const fill = g.color ? ` fill="${g.color}"` : "";
      const group = g.svg ? `<g${fill} transform="translate(${pen} 0)">${g.svg}</g>` : "";
      pen += g.advance;
      return group;
    });
    return `<g transform="translate(${left} ${origin + baseline * size}) scale(${size})">${ink.join("")}</g>`;
  });
  return `<g fill="${color}">${svg.join("")}</g>`;
}

// A grapheme boundary can be inside a word, e.g. between キ and ル in スキル.
// Preserve short dictionary words while still allowing long compounds to wrap.
function joinWords(chars, text, capacity) {
  if (!/[\p{Script=Han}\p{Script=Kana}\p{Script=Hira}\p{Script=Hangul}]/u.test(text)) return;
  const locale = /[\p{Script=Hira}\p{Script=Kana}]/u.test(text)
    ? "ja"
    : /\p{Script=Hangul}/u.test(text)
      ? "ko"
      : "zh";
  let offset = 0,
    i = 0;
  const words = new Intl.Segmenter(locale, { granularity: "word" });
  for (const { index, segment, isWordLike } of words.segment(text)) {
    const start = i;
    let width = 0;
    while (i < chars.length && offset < index + segment.length) {
      offset += chars[i].char.length;
      width += chars[i++].advance;
    }
    if (isWordLike && width <= capacity) {
      for (let j = start + 1; j < i; j++) chars[j].joinPrevious = true;
    }
  }
}

// Use the same outlines for measurement and drawing. Balance the wrap before drawing.
export function fit(
  book,
  text,
  label,
  box,
  {
    style = "sans",
    color,
    max,
    min,
    single = false,
    center = false,
    accent,
    spans = [],
    balance = 0.83,
  },
) {
  const chars = book(text, style, label);
  let offset = 0,
    index = 0;
  for (const glyph of chars) {
    while (index < spans.length && offset >= spans[index][1]) index++;
    if (index < spans.length && offset >= spans[index][0]) glyph.color = accent;
    offset += glyph.char.length;
  }
  const [, , w, h] = box;
  joinWords(chars, text, (w - 4) / min);
  // Keep words and addresses together whenever they fit at the minimum size.
  for (let i = 0; i < chars.length; ) {
    if (!western.test(chars[i].char)) {
      i++;
      continue;
    }
    const start = i;
    let width = 0;
    while (i < chars.length && western.test(chars[i].char)) width += chars[i++].advance;
    if (width * min <= w - 4) {
      for (let j = start + 1; j < i; j++) chars[j].joinPrevious = true;
    }
  }
  let best;
  for (let size = max; size >= min; size--) {
    if (best && size < best.size * balance) break;
    let layout = measure(chars, size, w);
    if (!layout || layout.height > h - 4 || (single && layout.lines.length > 1)) continue;
    if (best && layout.lines.length >= best.layout.lines.length) continue;
    if (layout.lines.length > 1 && style !== "mono") {
      for (let percent = 98; percent >= 65; percent -= 2) {
        const candidate = measure(chars, size, (w * percent) / 100);
        if (!candidate || candidate.height > h - 4 || candidate.lines.length > layout.lines.length)
          break;
        layout = candidate;
      }
    }
    best = { layout, size };
    if (layout.lines.length === 1) break;
  }
  if (best)
    return {
      height: best.layout.height,
      size: best.size,
      svg: typeset(best.layout, best.size, box, color, center),
    };
  throw new Error(`${label} cannot fit at ${min}px. Shorten the copy or choose another layout`);
}
