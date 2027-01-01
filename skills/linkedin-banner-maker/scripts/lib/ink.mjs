import { fit, raster } from "./art.mjs";
import { requireContrast, validateColors } from "./colors.mjs";
import { copy } from "./files.mjs";

export const palettes = {
  linen: { background: "#FFF7E8", text: "#1C2549", accent: "#AE3217" },
  cobalt: { background: "#F3F6FF", text: "#142047", accent: "#244FD1" },
  grove: { background: "#F2FAF3", text: "#122F2A", accent: "#006B54" },
  reef: { background: "#102D36", text: "#FFFAEB", accent: "#D0F86A" },
  iris: { background: "#312567", text: "#FBF6FE", accent: "#77E9D2" },
  ember: { background: "#211A24", text: "#FFF3DA", accent: "#FF965C" },
};
export function palette(choice) {
  const colors =
    typeof choice === "string" && Object.hasOwn(palettes, choice) ? palettes[choice] : choice;
  if (!colors || typeof colors === "string")
    throw new Error(
      "choose colors from " + Object.keys(palettes).join(", ") + " or supply brand colors",
    );
  validateColors(colors, "text", "colors");
  for (const key of ["text", "accent"]) requireContrast(colors[key], colors.background, 4.5, key);
  return colors;
}

export function only(object, fields, label) {
  if (!object || typeof object !== "object" || Array.isArray(object))
    throw new Error(label + " needs an object");
  const unused = Object.keys(object).find((key) => !fields.includes(key));
  if (unused) throw new Error(label + " unused field " + unused);
}

// Compare the actual alpha bounds of the isolated text with the reserved edges.
export function checkInk(svg, { width, height, safe: [left, top, w, h] }, label) {
  const { pixels } = raster(width, height, svg);
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!pixels[(y * width + x) * 4 + 3]) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0 || x0 < left || x1 >= left + w || y0 < top || y1 >= top + h) {
    throw new Error(label + " has missing text or ink in a reserved margin");
  }
}

// Store emphasis as UTF-16 spans so shaping and word breaking see a single clean string.
export function marked(value, label) {
  const spans = [];
  let text = "",
    cursor = 0;
  for (const match of value.matchAll(/\{\{([^{}\n]+)\}\}/gu)) {
    const before = value.slice(cursor, match.index);
    if (/\{\{|\}\}/u.test(before) || !match[1].trim())
      throw new Error(label + " has invalid emphasis");
    text += before;
    spans.push([text.length, text.length + match[1].length]);
    text += match[1];
    cursor = match.index + match[0].length;
  }
  const rest = value.slice(cursor);
  if (/\{\{|\}\}/u.test(rest)) throw new Error(label + " has invalid emphasis");
  return { text: text + rest, spans };
}

export function lettering(book, frame, label) {
  const [left, top, width, height] = frame.safe;
  const boxes = [];
  const runs = [],
    sizes = new Map();
  return {
    add(field, value, box, options) {
      const [x, y, w, h] = box;
      const name = label + " " + field;
      if (
        x < left ||
        y < top ||
        x + w > left + width ||
        y + h > top + height ||
        boxes.some(([a, b, c, d]) => x < a + c && a < x + w && y < b + d && b < y + h)
      ) {
        throw new Error(name + " overlaps another field or a margin");
      }
      boxes.push(box);
      const indent = options.indent ? value.match(/^ */u)[0] : "";
      const raw =
        indent + copy(options.indent ? value.slice(indent.length) : value, name, !options.single);
      const { text, spans } = options.accent ? marked(raw, name) : { text: raw, spans: [] };
      if (spans.length) copy(text, name, !options.single);
      const draw = (max) =>
        fit(book, text, name, box, {
          ...options,
          spans,
          max,
          balance: max < options.max ? 1 : options.balance,
        });
      const { size, svg, height: inkHeight } = draw(options.max);
      options.onMeasure?.(inkHeight);
      const group = options.group;
      if (group) sizes.set(group, Math.min(sizes.get(group) ?? size, size));
      runs.push({ draw, size, svg, group });
      return text;
    },
    finish() {
      // Match type size across cells or list items, including those that need less space.
      const layer = runs
        .map(({ draw, size, svg, group }) =>
          group && sizes.get(group) < size ? draw(sizes.get(group)).svg : svg,
        )
        .join("");
      checkInk(layer, frame, label);
      return layer;
    },
  };
}
