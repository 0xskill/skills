import { fit, raster, rect } from "./art.mjs";
import { requireContrast, validateColors } from "./colors.mjs";
import { copy } from "./files.mjs";

export const W = 1080, H = 1920;
const safe = { left: 80, top: 200, right: 900, bottom: 1480 };
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const ink = "#1B2242", paper = "#FFF7E6", vermilion = "#B52E10";

export function theme(colors = { background: paper, text: ink, accent: vermilion }) {
  validateColors(colors, "text", "colors");
  for (const name of ["text", "accent"]) requireContrast(colors[name], colors.background, 4.5, name);
  return colors;
}

// Check the rasterized outlines, including emoji bitmaps and edge pixels.
export function checkInk(layer, label) {
  const { pixels } = raster(W, H, layer);
  let visible = false;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!pixels[(y * W + x) * 4 + 3]) continue;
      if (x < safe.left || y < safe.top || x >= safe.right || y >= safe.bottom) {
        throw new Error(`${label} text enters a reserved margin at ${x},${y}`);
      }
      visible = true;
    }
  }
  if (!visible) throw new Error(label + " has no visible text");
}

export function overlay() {
  const { left, top, right, bottom } = safe;
  const shade = "#FB3277";
  return `<g opacity=".46">` + rect(0, 0, W, top, shade) + rect(0, bottom, W, H - bottom, shade) +
    rect(0, top, left, bottom - top, shade) + rect(right, top, W - right, bottom - top, shade) +
    `</g><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"
      fill="none" stroke="#20E5AC" stroke-width="6" stroke-dasharray="18 12"/>`;
}

function burst(x, y, radius, color) {
  return `<g transform="translate(${x} ${y}) scale(${radius / 100})">` +
    repeat(12, i => `<path transform="rotate(${i * 30})" fill="${color}" d="M-10 -100H10L6 0H-6Z"/>`) + "</g>";
}

function waves(color) {
  return repeat(5, i => `<path transform="translate(0 ${i * 60})" fill="none" stroke="${color}" stroke-width="26"
      d="M-50 1680 Q120 1510 290 1680 T630 1680 T970 1680 T1310 1680"/>`);
}

// Text boxes are exclusive. Keep decorations in a separate layer for the margin test.
export function design(book, row, number, total, series, colors) {
  const label = "slide " + number;
  const { background: bg, text: fg, accent: pop } = colors;
  const fields = new Set(["role", "layout", "headline"]);
  const boxes = [];
  let layer = "", art = rect(0, 0, W, H, bg);
  function type(key, value, box, max, color = fg, center = false, min = 44, single = false) {
    const [x, y, w, h] = box;
    if (x < safe.left || y < safe.top || x + w > safe.right || y + h > safe.bottom ||
        boxes.some(([a, b, c, d]) => x < a + c && a < x + w && y < b + d && b < y + h)) {
      throw new Error(`${label} ${key} box overlaps text or a margin`);
    }
    boxes.push(box);
    const name = label + " " + key;
    layer += fit(book, copy(value, name, !single), name, box, { color, max, min, center, single });
  }
  function header(color = fg) {
    art += rect(96, 313, 792, 4, color);
    type("series", series, [96, 217, 585, 74], 40, color, false, 30, true);
    type("position", number + " / " + total, [706, 217, 182, 74], 37, color, true, 30, true);
  }

  switch (row.layout) {
    case "headline": {
      fields.add("body");
      const end = number === total;
      const base = end ? fg : bg;
      const title = end ? bg : fg;
      const accent = end ? bg : pop;
      art = rect(0, 0, W, H, base) + burst(918, -28, 209, accent) + waves(accent);
      header(title);
      type("headline", row.headline, [94, 412, 795, 626], 164, title);
      art += rect(96, 1068, 142, 18, accent);
      type("body", row.body, [94, 1120, 792, 270], 72, accent);
      break;
    }
    case "list": {
      fields.add("items");
      const items = row.items;
      if (!Array.isArray(items) || items.length < 2 || items.length > 5) {
        throw new Error(label + " needs 2–5 items");
      }
      art += rect(0, 0, W, 622, pop) + rect(0, 1560, W, 360, fg) +
        repeat(8, i => burst(40 + i * 150, 1716, 53, bg));
      header(bg);
      type("headline", row.headline, [94, 354, 796, 224], 98, bg);
      const step = 776 / items.length;
      items.forEach((item, i) => {
        const y = 658 + step * i;
        if (i) art += rect(96, y - 2, 792, 3, fg);
        art += circle(145, y + step / 2, 48, pop);
        type("index", String(i + 1), [106, y + step / 2 - 40, 78, 80], 50, bg, true);
        type("item " + (i + 1), item, [230, y + 16, 652, step - 32], 66);
      });
      break;
    }
    case "compare": {
      fields.add("top");
      fields.add("bottom");
      header();
      type("headline", row.headline, [96, 358, 792, 228], 93);
      art += rect(0, 630, W, 404, fg) + rect(0, 1034, W, 886, pop) + rect(0, 1029, W, 10, bg) +
        `<path d="M752 1030H884L818 1096Z" fill="${bg}"/>` +
        repeat(9, i => `<path d="M${i * 162 - 340} 1920l380 -380h66l-380 380Z" fill="${bg}"/>`);
      type("top", row.top, [96, 682, 792, 302], 80, bg);
      type("bottom", row.bottom, [96, 1110, 792, 316], 80, bg);
      break;
    }
    case "number": {
      fields.add("value");
      header();
      art += circle(492, 691, 328, pop) + burst(830, 464, 72, fg) +
        circle(492, 1990, 456, fg) + circle(492, 1990, 316, bg) + circle(492, 1990, 194, pop);
      type("value", row.value, [237, 491, 510, 400], 380, bg, true, 96, true);
      type("headline", row.headline, [94, 1086, 796, 344], 104, fg, true);
      break;
    }
    default: throw new Error(label + " choose headline, list, compare or number");
  }
  const extra = Object.keys(row).find(key => !fields.has(key));
  if (extra) throw new Error(`${label} unused field ${extra}`);
  checkInk(layer, label);
  return art + layer;
}

export function sheet(pages) {
  const columns = pages.length <= 5 ? pages.length : Math.round(Math.sqrt(pages.length * 2));
  const rows = Math.ceil(pages.length / columns);
  const width = 288 * columns + 18, height = 498 * rows + 18;
  const body = rect(0, 0, width, height, "#CBD1DB") + pages.map((page, i) => {
    const row = Math.floor(i / columns);
    const empty = Math.max(0, columns * (row + 1) - pages.length);
    const x = 18 + (i % columns + empty / 2) * 288, y = 18 + row * 498;
    return `<svg x="${x}" y="${y}" width="270" height="480" viewBox="0 0 ${W} ${H}" overflow="hidden">${page}</svg>`;
  }).join("");
  return { width, height, body };
}
