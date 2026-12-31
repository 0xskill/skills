import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { block, copy, output } from "./files.mjs";
import { fontBook } from "./fonts.mjs";
import { png } from "./art.mjs";
import { cardArt, overview } from "./layouts.mjs";
import { requireContrast, validateColors } from "./colors.mjs";

const formats = [["16x9", 1600, 900], ["4x5", 1080, 1350]];

function brand(colors, field) {
  validateColors(colors, "text", field);
  requireContrast(colors.text, colors.background, 4.5, field + ".text");
  requireContrast(colors.accent, colors.background, 3, field + ".accent");
  return colors;
}

function description(value, field) {
  const text = copy(value, field, true);
  if ([...text].length > 1000) throw new Error(`${field} exceeds 1000 characters`);
  return block(text);
}

export function cards(input, dir, write) {
  if (!Array.isArray(input?.cards) || !input.cards.length) throw new Error("supply at least one card");
  const credit = input.credit === undefined ? "" : copy(input.credit, "credit");
  const sheetAlt = description(input.overviewAlt, "overviewAlt");
  const theme = input.colors === undefined ? undefined : brand(input.colors, "colors");
  const alt = [], images = new Map();
  const book = fontBook();
  const pairs = input.cards.map((row, i) => {
    const number = String(i + 1).padStart(2, "0");
    const label = `card ${number}`;
    const text = copy(row.text, label, true);
    const desc = description(row.alt, label + " alt");
    const position = number + "/" + String(input.cards.length).padStart(2, "0");
    const colors = row.colors === undefined ? theme : brand(row.colors, label + " colors");
    const spec = { text, credit, position, label, layout: row.layout ?? input.layout, colors };
    return formats.map(([ratio, width, height]) => {
      const name = `${number}-${ratio}.png`;
      const body = cardArt(book, spec, width, height);
      images.set(name, { width, height, body });
      alt.push(`## cards/${name}\n\n${desc}`);
      return body;
    });
  });
  const folder = join(dir, "cards");
  if (write) mkdirSync(folder, { recursive: true });
  const files = readdirSync(folder).filter(f => /\.png$/iu.test(f));
  const extra = files.find(f => !images.has(f));
  if (extra) throw new Error(`unexpected cards/${extra}. Use a clean output directory`);
  if (!write && files.length !== images.size) throw new Error(`expected ${images.size} card PNGs, found ${files.length}`);

  for (const [name, { width, height, body }] of images) {
    const size = png(folder, name, width, height, body, write);
    if (size > 5000000) throw new Error(`${name} exceeds the local 5 MB check`);
  }
  const sheet = overview(pairs);
  png(dir, "overview.png", sheet.width, sheet.height, sheet.svg, write);
  alt.push(`## overview.png\n\n${sheetAlt}`);
  output(dir, "alt-text.md", alt.join("\n\n") + "\n", write);
  console.log(`OK ${write ? "wrote" : "checked"} ${pairs.length} × (1600x900 + 1080x1350), overview ${sheet.width}x${sheet.height}, ${alt.length} descriptions`);
}
