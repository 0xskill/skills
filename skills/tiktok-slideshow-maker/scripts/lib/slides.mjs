import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { png } from "./art.mjs";
import { block, copy, output } from "./files.mjs";
import { dependency, fontBook } from "./fonts.mjs";
import { design, H, overlay, sheet, theme, W } from "./layouts.mjs";

export function caption(input) {
  function field(name, max) {
    const value = copy(input[name], name, name === "description");
    if (value.length > max) throw new Error(`${name} ${value.length} / ${max} UTF-16`);
    return block(value) + `\n${value.length} / ${max} UTF-16`;
  }
  return field("title", 90) + "\n\n" + field("description", 4000) + "\n";
}

const filename = i => String(i + 1).padStart(2, "0");

function inventory(dir, count, write) {
  if (write) mkdirSync(dir, { recursive: true });
  const names = readdirSync(dir);
  const expected = new Set(Array.from({ length: count }, (_, i) =>
    [filename(i) + ".png", filename(i) + ".jpg"]).flat());
  const extra = names.find(name => /\.(?:png|jpe?g)$/iu.test(name) && !expected.has(name));
  if (extra) throw new Error("unexpected slides/" + extra + ". Use a clean output folder");
  if (!write) {
    const missing = [...expected].find(name => !names.includes(name));
    if (missing) throw new Error("missing slides/" + missing);
  }
}

export function slideshow(input, dir, write) {
  const pages = input?.slides;
  if (!Array.isArray(pages) || pages.length < 2 || pages.length > 35) throw new Error("supply 2–35 slides");
  const total = pages.length;
  if (pages[0]?.role !== "hook" || !["summary", "cta"].includes(pages.at(-1)?.role)) {
    throw new Error("use hook first and summary or cta last");
  }
  if (pages.slice(1, -1).some(row => !row || row.role !== undefined)) throw new Error("omit role on middle slides");
  const series = copy(input.series, "series");
  const copyFile = caption(input);
  const colors = theme(input.colors);
  const book = fontBook();
  const jpeg = dependency("jpeg-js", "0.4.4");
  const art = pages.map((row, i) => design(book, row, i + 1, total, series, colors));
  const folder = join(dir, "slides");
  inventory(folder, total, write);
  for (const [i, page] of art.entries()) {
    const stem = filename(i);
    const { bytes, image } = png(folder, stem + ".png", W, H, page, write);
    const { data } = jpeg.encode({ data: image.pixels, width: W, height: H }, 94);
    if (bytes > 20000000 || data.length > 20000000) throw new Error(stem + " exceeds 20 MB");
    output(folder, stem + ".jpg", data, write);
  }
  const overview = sheet(art);
  png(dir, "overview.png", overview.width, overview.height, overview.body, write);
  png(dir, "safe-area.png", W, H, art[0] + overlay(), write);
  output(dir, "caption.md", copyFile, write);
  console.log(`OK ${write ? "wrote" : "verified"} ${total} PNG/JPEG pairs ${W}x${H}, margins, overview, safe-area and caption`);
}
