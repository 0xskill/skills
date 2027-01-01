// Only opaque sRGB colors may enter SVG attributes.
export function validateColors(colors, ink, field) {
  const keys = ["background", ink, "accent"];
  if (
    !colors ||
    typeof colors !== "object" ||
    Array.isArray(colors) ||
    Object.keys(colors).length !== keys.length
  ) {
    throw new Error(`${field} needs exactly ${keys.join(", ")} in #RRGGBB`);
  }
  for (const key of keys) {
    if (typeof colors[key] !== "string" || !/^#[0-9a-fA-F]{6}$/u.test(colors[key])) {
      throw new Error(`${field}.${key} needs a #RRGGBB color`);
    }
  }
}

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

export function mix(from, to, amount) {
  const end = rgb(to);
  const channels = rgb(from).map((start, i) => Math.round(start + (end[i] - start) * amount));
  return "#" + channels.map((value) => value.toString(16).padStart(2, "0")).join("");
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function requireContrast(ink, background, minimum, label) {
  const a = luminance(ink),
    b = luminance(background);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  if (ratio < minimum) {
    // Never round a failing ratio up to the threshold in the diagnostic.
    const value =
      Number(ratio.toFixed(2)) < minimum ? ratio.toFixed(2) : Math.floor(ratio * 1000) / 1000;
    throw new Error(
      `${label} contrast against background is ${value}:1, need at least ${minimum}:1`,
    );
  }
}
