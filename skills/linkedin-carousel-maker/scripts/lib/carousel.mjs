import { mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { png, raster, rect } from "./art.mjs";
import { block, copy, output } from "./files.mjs";
import { fontBook } from "./fonts.mjs";
import { marked, only, palette } from "./ink.mjs";
import { choosePattern } from "./patterns.mjs";
import { pageDesign, middleLayouts } from "./layouts.mjs";
import { document, inspectPDF } from "./pdf.mjs";

const english = {
  title: "Document title",
  post: "Post",
  pages: "Text of each page",
  points: "code points",
};

export function caption({ title, post, labels = english }) {
  only(labels, Object.keys(english), "labels");
  const heading = (key) => copy(labels[key], "labels." + key);
  function field(key, value) {
    const text = copy(marked(copy(value, key, true), key).text, key, true);
    const points = Array.from(text).length;
    const limit = key === "post" ? " / 3000" : "";
    if (limit && Math.max(points, text.length) > 3000)
      throw new Error("post exceeds 3000 characters");
    return (
      "## " +
      heading(key) +
      "\n\n" +
      block(text) +
      `\n\n${points} ${heading("points")}${limit} · ${text.length} UTF-16${limit}\n\n`
    );
  }
  return field("title", title) + field("post", post) + "## " + heading("pages") + "\n\n";
}

function inventory(dir, count, write) {
  if (write) mkdirSync(dir, { recursive: true });
  const actual = readdirSync(dir);
  const names = Array.from({ length: count }, (_, i) => String(i + 1).padStart(3, "0") + ".png");
  const extra = actual.find((name) => /\.png$/iu.test(name) && !names.includes(name));
  if (extra) throw new Error("unexpected pages/" + extra + ". Use an empty output folder");
  if (!write) {
    const missing = names.find((name) => !actual.includes(name));
    if (missing) throw new Error("missing pages/" + missing);
  }
  return names;
}

// Raster thumbnails keep the contact sheet small even for long documents.
function overview(frame, count) {
  const columns = count <= 4 ? count : Math.ceil(Math.sqrt(count * 1.4));
  const rows = Math.ceil(count / columns);
  const w = Math.min(400, Math.floor(4400 / columns / 4) * 4);
  const h = (w * frame.height) / frame.width;
  const gap = 16;
  const width = gap + columns * (w + gap),
    height = gap + rows * (h + gap);
  let body = rect(0, 0, width, height, "#D5D8DF");
  return {
    add(svg, i) {
      const row = Math.floor(i / columns);
      const empty = Math.max(0, (row + 1) * columns - count);
      const x = gap + ((i % columns) + empty / 2) * (w + gap),
        y = gap + row * (h + gap);
      const thumb = raster(w, h, `<g transform="scale(${w / frame.width})">${svg}</g>`).asPng();
      body += `<image x="${x}" y="${y}" width="${w}" height="${h}" xlink:href="data:image/png;base64,${thumb.toString("base64")}"/>`;
    },
    finish(dir, write) {
      png(dir, "overview.png", width, height, body, write);
    },
  };
}

export function layoutNotes(pages) {
  const notes = [];
  for (let i = 2; i < pages.length; i++) {
    const layout = pages[i].layout;
    if (
      pages[i - 1].layout === layout &&
      pages[i - 2].layout === layout &&
      pages[i - 3]?.layout !== layout
    )
      notes.push(
        `NOTE Pages ${i - 1}–${i + 1} repeat ${layout}. Consider another layout that suits the content.`,
      );
  }
  return notes;
}

export function carousel(input, dir, write) {
  only(
    input,
    ["format", "credit", "colors", "pattern", "title", "post", "labels", "pages"],
    "carousel",
  );
  const { pages, credit, format = "portrait", pattern } = input;
  if (!Array.isArray(pages) || pages.length < 2 || pages.length > 300)
    throw new Error("supply 2–300 pages");
  const count = pages.length;
  if (
    pages[0]?.layout !== "cover" ||
    pages.at(-1)?.layout !== "closing" ||
    pages.slice(1, -1).some((page) => !middleLayouts.includes(page?.layout))
  ) {
    throw new Error(
      "use cover first, " + middleLayouts.join(", ") + " in the middle and closing last",
    );
  }
  if (!["portrait", "square"].includes(format)) throw new Error("choose portrait or square");
  const width = 1080,
    height = format === "square" ? 1080 : 1350;
  const frame = { width, height, safe: [64, 48, 952, height - 96] };
  const file = join(dir, "carousel.pdf");
  let original;
  if (!write) {
    // Diagnose a foreign PDF before checking the accompanying design choices.
    const info = statSync(file, { throwIfNoEntry: false });
    if (!info?.isFile()) throw new Error("Missing carousel.pdf. Run render-carousel.mjs first");
    if (info.size > 100000000) throw new Error("carousel.pdf exceeds 100 MB");
    original = readFileSync(file);
    inspectPDF(original, width, height, pages);
    for (const note of layoutNotes(pages)) console.log(note);
  }
  choosePattern(pattern);
  const colors = palette(input.colors);
  const intro = caption(input);
  const folder = join(dir, "pages");
  const names = inventory(folder, count, write);
  const book = fontBook();
  const pdf = document(width, height, count);
  const sheet = overview(frame, count);
  const transcript = [];
  for (const [i, page] of pages.entries()) {
    const { svg, text } = pageDesign(book, frame, page, i + 1, count, credit, colors, pattern);
    transcript.push(text);
    const { image } = png(folder, names[i], width, height, svg, write);
    pdf.add(image.pixels, page.url);
    sheet.add(svg, i);
  }
  const data = pdf.finish();
  if (write) output(dir, "carousel.pdf", data, true);
  else if (!original.equals(data)) throw new Error("carousel.pdf differs from the checked pages");
  sheet.finish(dir, write);
  output(dir, "post.md", intro + block(transcript.join("\n\n")) + "\n", write);
  console.log(
    `OK ${write ? "wrote" : "verified"} ${count} pages ${width}x${height}, PDF ${data.length} bytes, overview, post counts and transcript`,
  );
}
