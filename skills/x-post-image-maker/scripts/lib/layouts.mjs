import { fit, rect } from "./art.mjs";
import { mix } from "./colors.mjs";

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const circle = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

export function cardArt(book, card, w, h) {
  const { layout, text, credit, label, position, colors } = card;
  const tall = h > w;
  const body = (box, color, style, max, center = false) =>
    fit(book, text, label, box, { color, style, max, min: 36, center });
  const footer = (x, y, color, style = "sans") => {
    const small = { color, style, max: 34, min: 24, single: true };
    const byline = credit ? fit(book, credit, "credit", [x, y, w - x * 2 - 192, 56], small) : "";
    return byline + fit(book, position, "position", [w - x - 160, y, 160, 56], { ...small, center: true });
  };

  switch (layout) {
    case "quote": {
      const { background, text: ink, accent } = colors ?? {
        background: "#FFF3DF", text: "#28213D", accent: "#E14523",
      };
      const mark = `<path fill="${accent}" d="M0 96C0 41 35 9 81 0L89 20Q43 34 40 66C104 49 113 145 50 145Q0 145 0 96Z"/>`;
      return rect(0, 0, w, h, background) +
        `<g transform="translate(${w / 2 - 79} 56) scale(.8)">${mark}<g transform="translate(106 0)">${mark}</g></g>` +
        body([90, 202, w - 180, h - 388], ink, "serif", tall ? 123 : 134, true) +
        rect(90, h - 139, w - 180, 3, ink) + footer(90, h - 114, ink);
    }
    case "terminal": {
      const {
        background, text: ink, accent, frame = mix(background, accent, 0.17),
        prompt = accent, light = ink, dim = mix(background, ink, 0.42), rule = mix(background, ink, 0.2),
      } = colors ?? {
        background: "#11191F", text: "#EBFFFA", accent: "#60DFC7", frame: "#09212A",
        prompt: "#B3FF94", light: "#60DFC7", dim: "#50697B", rule: "#29404E",
      };
      return rect(0, 0, w, h, frame) + rect(48, 48, w - 96, h - 96, background, 28) +
        [prompt, light, dim].map((c, i) => circle(105 + i * 43, 101, 12, c)).join("") +
        rect(48, 149, w - 96, 2, rule) +
        `<path d="M102 ${h / 2 - 24}l28 24-28 24" fill="none" stroke="${prompt}" stroke-width="12"/>` +
        body([175, 191, w - 265, h - 382], ink, "mono", 96) +
        rect(48, h - 151, w - 96, 2, rule) + footer(96, h - 127, accent, "mono");
    }
    case "note": {
      const {
        background, text: ink, accent, desk = mix(background, ink, 0.13), grid = mix(background, ink, 0.22),
        shadow = mix(background, ink, 0.36), tape = accent, stripe = mix(accent, background, 0.36),
      } = colors ?? {
        background: "#FFF197", text: "#2D3348", accent: "#CC5732", desk: "#E6DBBC", grid: "#B4AC98",
        shadow: "#B6A67B", tape: "#FC885F", stripe: "#F6B884",
      };
      return rect(0, 0, w, h, desk) +
        repeat(Math.ceil(h / 40), i => rect(0, i * 40, w, 1, grid)) +
        repeat(Math.ceil(w / 40), i => rect(i * 40, 0, 1, h, grid)) +
        rect(82, 95, w - 144, h - 150, shadow) + rect(68, 80, w - 144, h - 150, background) +
        `<g transform="translate(${w / 2} 80) rotate(-4)" opacity=".9">${rect(-162, -32, 324, 64, tape)}${repeat(13, i => rect(-150 + i * 24, -32, 4, 64, stripe))}</g>` +
        body([136, 168, w - 272, h - 421], ink, "sans", 116) +
        `<path d="M136 ${h - 214}q140 -14 311 -4" stroke="${accent}" stroke-width="10" fill="none"/>` +
        footer(136, h - 178, ink);
    }
    case "index": {
      const { background, text: ink, accent } = colors ?? {
        background: "#1F39BD", text: "#FFFCF3", accent: "#DFEE5A",
      };
      const panel = tall ? rect(0, 0, w, 285, accent) : rect(0, 0, 330, h, accent);
      const number = fit(book, position.split("/")[0], "index", [32, 36, 266, 210],
        { color: background, max: 214, min: 44, single: true, center: true });
      const fan = repeat(16, i => `<path transform="rotate(${i * 22.5})" d="M-9 -100H9L4 0H-4Z" fill="${background}"/>`);
      const [cx, cy] = tall ? [w - 154, 142] : [165, h - 156];
      const x = tall ? 80 : 407, y = tall ? 345 : 80;
      const byline = credit ? fit(book, credit, "credit", [x, h - 123, w - x - 80, 60],
        { color: accent, min: 24, max: 37, single: true }) : "";
      return rect(0, 0, w, h, background) + panel + number + `<g transform="translate(${cx} ${cy})">${fan}</g>` +
        body([x, y, w - x - 80, h - y - 198], ink, "sans", 142) +
        rect(x, h - 155, w - x - 80, 4, accent) + byline;
    }
    default: throw new Error(`${label}: choose quote, terminal, note or index`);
  }
}

export function overview(pairs) {
  // A column of three pairs fits a single page without an empty fourth cell.
  const cols = pairs.length <= 3 ? 1 : Math.ceil(Math.sqrt(pairs.length / 2));
  const width = cols * 756 + 40;
  const height = Math.ceil(pairs.length / cols) * 310 + 40;
  let svg = rect(0, 0, width, height, "#DCE1E9");
  pairs.forEach(([wide, tall], i) => {
    const x = 40 + i % cols * 756, y = 40 + Math.floor(i / cols) * 310;
    svg += `<g transform="translate(${x} ${y}) scale(.3)">${wide}</g>` +
      `<g transform="translate(${x + 500} ${y}) scale(.2)">${tall}</g>`;
  });
  return { width, height, svg };
}
