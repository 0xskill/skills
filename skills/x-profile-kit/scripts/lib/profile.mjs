import { block, copy, output } from "./files.mjs";
import { measurePost, STANDARD_LIMIT } from "./x-text.mjs";
import { fontBook } from "./fonts.mjs";
import { fit, png, raster, rect } from "./art.mjs";
import { headerDesign } from "./patterns.mjs";

export const WIDTH = 1500, HEIGHT = 500;
// These are our design margins, in canvas pixels. See references/x-limits.md.
export const safe = { left: 480, top: 90, right: 1400, bottom: 410 };

function variants(values, field, limit) {
  if (!Array.isArray(values) || values.length !== 3) throw new Error(`supply three ${field}`);
  const texts = values.map((v, i) => copy(v, `${field}[${i}]`));
  if (new Set(texts).size !== 3) throw new Error(`give distinct ${field}`);
  return texts.map((text, i) => {
    const count = [...text].length;
    if (count > limit) throw new Error(`${field}[${i}] has ${count} / ${limit} characters`);
    return `${block(text)}\n${count} / ${limit}`;
  });
}

export function profileText(input) {
  const names = variants(input.names, "names", 50);
  const bios = variants(input.bios, "bios", 160);
  const pin = copy(input.pinned, "pinned", true);
  const { count, links } = measurePost(pin);
  if (count > STANDARD_LIMIT) throw new Error(`pinned has ${count} / ${STANDARD_LIMIT} weighted units`);
  const sections = names.map((name, i) => `## ${"ABC"[i]}\n\n${name}\n\n${bios[i]}`);
  sections.push(`## 📌\n\n${block(pin)}\n${count} / ${STANDARD_LIMIT}`);
  if (links.length || input.bios.some(bio => measurePost(bio).links.length)) {
    sections.push(`> ${copy(input.linkReason, "linkReason")}`);
  }
  return sections.join("\n\n") + "\n";
}

function overlay() {
  const { left, top, right, bottom } = safe;
  const shade = "#EA4269";
  const margins = rect(0, 0, WIDTH, top, shade) + rect(0, bottom, WIDTH, HEIGHT - bottom, shade) +
    rect(0, top, left, bottom - top, shade) + rect(right, top, WIDTH - right, bottom - top, shade);
  return `<g opacity=".38">${margins}</g>
    <circle cx="230" cy="480" r="198" stroke="#FFF6DF" stroke-width="4" fill="${shade}" fill-opacity=".76"/>
    <rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" stroke="#87FCE0"
      stroke-width="3" stroke-dasharray="14 10" fill="none"/>`;
}

export function checkInk(textLayer) {
  const { pixels } = raster(WIDTH, HEIGHT, textLayer);
  let visible = false;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      if (!pixels[(y * WIDTH + x) * 4 + 3]) continue;
      if (x < safe.left || x >= safe.right || y < safe.top || y >= safe.bottom) {
        throw new Error(`header ink in reserved area at ${x},${y}`);
      }
      visible = true;
    }
  }
  if (!visible) throw new Error("blank header text");
}

export function profile(input, dir, write) {
  const markdown = profileText(input);
  const title = copy(input.header?.title, "header.title", true);
  const subtitle = input.header.subtitle === undefined ? "" : copy(input.header.subtitle, "header.subtitle");
  const { colors, pattern } = headerDesign(input.header);
  const book = fontBook();
  const header = fit(book, title, "header.title", [500, 106, 875, subtitle ? 188 : 288],
    { color: colors.title, max: 132, min: 48 });
  const detail = subtitle ? fit(book, subtitle, "header.subtitle", [500, 315, 875, 74],
    { color: colors.accent, max: 49, min: 30, single: true }) : "";
  const ink = header + detail;
  checkInk(ink);
  const art = rect(0, 0, WIDTH, HEIGHT, colors.background) + pattern + ink;
  png(dir, "header.png", WIDTH, HEIGHT, art, write);
  png(dir, "header-safe-area.png", WIDTH, HEIGHT, art + overlay(), write);
  output(dir, "profile.md", markdown, write);
  console.log(`OK ${write ? "wrote" : "checked"} three name/bio pairs, one pin, both 1500x500 headers and text margins`);
}
