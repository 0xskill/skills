import { raster } from "./art.mjs";
// Parse a deliberately small shape grammar. Emit only validated tokens, never raw XML.
const shapes = {
  path: ["d"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  polygon: ["points"],
  polyline: ["points"],
  g: [],
};
const paint = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
  "fill-rule",
];
const number = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/u;
function valid(key, value) {
  switch (key) {
    case "fill":
    case "stroke":
      return /^(?:none|#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?)$/u.test(value);
    case "stroke-linecap":
      return ["round", "square", "butt"].includes(value);
    case "stroke-linejoin":
      return ["round", "bevel", "miter"].includes(value);
    case "fill-rule":
      return ["evenodd", "nonzero"].includes(value);
    case "d":
      return (
        /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +\s-]+$/u.test(value) &&
        /\d/u.test(value) &&
        !/[0-9]{6}/u.test(value)
      );
    case "points": {
      const list = value.trim().split(/[,\s]+/u);
      return (
        list.length >= 4 &&
        list.length % 2 === 0 &&
        list.every((n) => number.test(n) && Math.abs(Number(n)) <= 10000)
      );
    }
    default: {
      if (!number.test(value)) return false;
      const n = Number(value);
      if (key.endsWith("opacity")) return n >= 0 && n <= 1;
      if (["width", "height", "r", "rx", "ry", "stroke-width"].includes(key))
        return n >= 0 && n <= 10000;
      return Math.abs(n) <= 10000;
    }
  }
}

function fragment(source) {
  function reject(detail) {
    throw new Error("art needs only basic SVG shapes. " + detail);
  }
  if (typeof source !== "string" || source.length > 24000)
    reject("Limit the fragment to 24000 characters.");
  const open = /<([a-z]+)/uy,
    close = /<\/([a-z]+)\s*>/uy;
  const attribute = /\s+([a-z][a-z0-9-]*)\s*=\s*(?:"([^"<>&]*)"|'([^'<>&]*)')/uy;
  const end = /\s*(\/?)>/uy,
    space = /\s*/uy;
  let cursor = 0,
    count = 0,
    body = "";
  const stack = [];
  function take(re) {
    re.lastIndex = cursor;
    const match = re.exec(source);
    if (match) cursor = re.lastIndex;
    return match;
  }
  while (cursor < source.length) {
    take(space);
    if (cursor === source.length) break;
    const closing = take(close);
    if (closing) {
      if (stack.pop() !== closing[1]) reject("Mismatched closing tag.");
      body += "</" + closing[1] + ">";
      continue;
    }
    const tag = take(open)?.[1];
    if (!Object.hasOwn(shapes, tag) || stack.length > 12 || (stack.length && stack.at(-1) !== "g"))
      reject("Check element or nesting at " + cursor);
    if (tag !== "g" && ++count > 256) reject("Limit to 256 shapes.");
    body += "<" + tag;
    const seen = new Set();
    for (let match; (match = take(attribute)); ) {
      const key = match[1],
        value = match[2] ?? match[3];
      if (
        seen.has(key) ||
        !(shapes[tag].includes(key) || paint.includes(key)) ||
        !valid(key, value)
      )
        reject("Invalid " + tag + " attribute " + key);
      seen.add(key);
      body += " " + key + '="' + value + '"';
    }
    const stop = take(end);
    if (!stop) reject("Invalid attributes or tag ending.");
    if (!stop[1]) stack.push(tag);
    body += stop[1] + ">";
  }
  if (stack.length || !count) reject("Use closed tags and at least one shape.");
  return body;
}

// The bounding box and clip identifier come from the layout, never from the fragment.
export function drawing(source, [x, y, w, h], id, color) {
  const shapes = fragment(source);
  const sample = raster(100, 100, `<g fill="${color}">${shapes}</g>`);
  if (!sample.pixels.some((v, i) => i % 4 === 3 && v))
    throw new Error("art is empty inside the 100 × 100 frame. Check the shape geometry and paint.");
  const size = Math.min(w, h);
  const left = x + (w - size) / 2,
    top = y + (h - size) / 2;
  return (
    `<defs><clipPath id="${id}"><rect x="${left}" y="${top}" width="${size}" height="${size}"/></clipPath></defs>` +
    `<g clip-path="url(#${id})"><g fill="${color}" transform="translate(${left} ${top}) scale(${size / 100})">${shapes}</g></g>`
  );
}
