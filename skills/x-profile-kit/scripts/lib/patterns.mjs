import { rect } from "./art.mjs";
import { mix, requireContrast, validateColors } from "./colors.mjs";

const palette = (background, title, accent, spot, shade) => ({ background, title, accent, spot, shade });

export const palettes = {
  atlas: { ...palette("#11243D", "#FFF5DD", "#82F2D0", "#FF6F47", "#3968EC"),
    paper: "#FFF2D1", lining: "#70D6B6", seam: "#13223C" },
  fern: palette("#103C35", "#FFF9DA", "#D4F079", "#FF9969", "#37AA87"),
  plum: palette("#361C43", "#FFF0F6", "#FFA994", "#FFCC58", "#A787FF"),
  carbon: palette("#15181D", "#F5F8FF", "#CAFA59", "#61D1FF", "#6571EF"),
  clay: palette("#FFF0D8", "#402321", "#B1371B", "#FC9745", "#B99677"),
  lagoon: palette("#DBF5F4", "#092F50", "#006D78", "#F87845", "#55BABC"),
  iris: palette("#EEE8FF", "#241647", "#5943BF", "#F36982", "#AD9AFF"),
  rose: palette("#FFE6EB", "#571633", "#AA2050", "#EF8652", "#D687AB"),
};

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, color, width) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

function folds({ background, title, accent, spot, shade, paper = title, lining = accent, seam = background }) {
  const sheet = (angle, fill) =>
    `<g transform="rotate(${angle} 234 270)">${rect(143, 109, 207, 289, fill, 23)}</g>`;
  const creases = repeat(5, i =>
    `<path d="M167 ${223 + i * 26}l43 -34 44 34 44 -34 38 34" stroke="${seam}" stroke-width="11" fill="none"/>`);
  return sheet(-24, shade) + sheet(-10, lining) + sheet(6, paper) +
    `<g transform="rotate(6 234 270)">${creases}</g>` + dot(318, 139, 74, spot);
}

function tide({ title, accent, spot, shade }) {
  // Trim both ends along the same cubic so the shorter bands stay parallel.
  const full = "M63 0C175 -115 265 98 418 -7";
  const inset = "M90 -22C181 -78 262 61 382 12";
  const short = "M115 -33C188 -51 257 35 349 22";
  const waves = [inset, full, full, full, full, inset, short];
  const colors = [title, accent, accent, shade, shade, title, accent];
  return dot(300, 148, 75, spot) +
    line("M90 134h67 M138 110h51 M175 134h12", title, 8) +
    waves.map((d, i) => `<g transform="translate(0 ${225 + i * 28})">${line(d, colors[i], i ? 17 : 12)}</g>`).join("");
}

function sprig({ background, title, accent, spot, shade }) {
  const leaf = (x, y, angle, size, fill) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">` +
    path("M0 0C-56 -38 -40 -111 0 -150C53 -98 46 -24 0 0Z", fill) +
    line("M0 0Q-9 -47 0 -111", background, 5) + "</g>";
  return line("M124 408Q232 297 270 187", title, 10) +
    leaf(269, 190, 29, 0.94, accent) + leaf(243, 246, -25, 1.12, title) +
    leaf(242, 247, 78, 1.18, shade) + leaf(191, 325, -39, 1.16, accent) +
    leaf(191, 325, 99, 1.15, title) + leaf(148, 376, -64, 0.65, shade) +
    dot(111, 146, 24, spot) + dot(145, 103, 13, spot) +
    dot(379, 280, 17, spot) + dot(366, 371, 9, accent);
}

function orbit({ background, title, accent, spot, shade }) {
  const star = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})">` +
    path("M0 -30Q4 -4 26 0Q4 4 0 30Q-4 4 -26 0Q-4 -4 0 -30Z", title) + "</g>";
  const ring = (radius, height, width, sweep, color) =>
    line(`M-${radius} 0A${radius} ${height} 0 0 ${sweep} ${radius} 0`, color, width);
  return star(119, 114, 1.3) + star(370, 345, 0.95) + star(197, 404, 0.58) +
    dot(87, 204, 7, shade) + dot(333, 91, 12, spot) + dot(401, 290, 6, accent) +
    `<g transform="translate(243 244) rotate(-25)">` +
    ring(199, 55, 5, 1, title) + ring(171, 39, 15, 1, spot) +
    dot(0, 0, 116, accent) + path("M-116 0A116 116 0 0 0 116 0Z", shade) +
    path("M-109 -40A116 116 0 0 1 -96 -65H96A116 116 0 0 1 109 -40Z", title) +
    line("M-70 -81H70", background, 6) +
    line("M-115 29A171 39 0 0 0 115 29", background, 25) + ring(171, 39, 15, 0, spot) +
    ring(199, 55, 5, 0, title) + dot(150, 36, 14, title) + "</g>";
}

function tiles({ background, title, accent, spot, shade }) {
  const arc = (x, y, color) => `<g transform="translate(${x} ${y})">` +
    repeat(5, i => {
      const r = 11 + 21 * i;
      return `<path d="M0 ${-r}A${r} ${r} 0 0 1 ${r} 0" fill="none" stroke="${color}" stroke-width="14"/>`;
    }) + "</g>";
  return `<g transform="translate(77 83)">` +
    arc(0, 104, accent) + rect(112, 0, 104, 104, shade) + dot(164, 52, 33, background) +
    path("M224 0A104 104 0 0 1 328 104H224Z", spot) +
    path("M0 112H104V216A104 104 0 0 1 0 112Z", title) + dot(164, 164, 52, accent) +
    repeat(4, i => rect(224 + 28 * i, 112, 18, 104, title)) +
    dot(52, 276, 52, spot) + dot(52, 276, 23, background) +
    arc(112, 328, title) + path("M224 224H328A104 104 0 0 1 224 328Z", shade) + "</g>";
}

function pulse({ title, accent, spot, shade }) {
  const heights = [50, 116, 79, 206, 300, 174, 91, 246, 170, 115, 50];
  const colors = [shade, accent, title, accent, spot, title, shade, accent, title, spot, shade];
  return heights.map((h, i) => {
    const x = 62 + i * 33;
    const y = 245 - h / 2;
    const cap = i % 3 === 1 ? dot(x + 12, y - 25, 10, title) :
      i % 3 === 2 ? dot(x + 12, y + h + 25, 10, accent) : "";
    return rect(x, y, 24, h, colors[i], 12) + cap;
  }).join("");
}

function routes({ background, title, accent, spot, shade }) {
  const node = (x, y, fill) => dot(x, y, 22, fill) + dot(x, y, 9, background);
  return repeat(9, i => repeat(8, j => dot(76 + i * 41, 106 + j * 41, 3, shade))) +
    line("M76 188H151Q178 188 178 161V133Q178 106 205 106H322", accent, 17) +
    line("M76 270H161Q179 270 192 257L248 201Q261 188 279 188H404", title, 17) +
    line("M76 352H202Q220 352 233 339L289 283Q302 270 320 270H404", shade, 17) +
    line("M281 393A41 41 0 0 1 322 352H404", spot, 17) +
    node(76, 188, accent) + node(322, 106, accent) + node(404, 188, title) +
    node(76, 352, shade) + node(281, 393, spot) + dot(76, 270, 13, title) +
    dot(404, 270, 13, shade) + dot(404, 352, 13, spot);
}

export const patterns = { folds, routes, tide, sprig, orbit, tiles, pulse };

function choose(options, key, field) {
  if (typeof key !== "string" || !Object.hasOwn(options, key)) {
    throw new Error(`header.${field} must be one of ${Object.keys(options).join(", ")}`);
  }
  return options[key];
}

export function headerDesign(header) {
  const draw = choose(patterns, header.pattern, "pattern");
  if ((header.palette === undefined) === (header.colors === undefined)) {
    throw new Error("choose exactly one of header.palette or header.colors");
  }
  let colors;
  if (header.colors === undefined) {
    colors = choose(palettes, header.palette, "palette");
  } else {
    validateColors(header.colors, "title", "header.colors");
    const { background, title, accent } = header.colors;
    // Keep overlapping shapes distinct even for a one-ink brand.
    const spot = mix(background, mix(accent, title, 0.25), 0.65);
    colors = { ...palette(background, title, accent, spot, mix(background, title, 0.42)),
      lining: mix(background, accent, 0.8) };
  }
  requireContrast(colors.title, colors.background, 4.5, "header.title");
  if (header.subtitle !== undefined) requireContrast(colors.accent, colors.background, 3, "header.subtitle");
  return { colors, pattern: draw(colors) };
}
