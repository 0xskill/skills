import { statSync } from "node:fs";
import { join } from "node:path";
import { png, rect } from "./art.mjs";
import { background, surface } from "./background.mjs";
import { copy } from "./files.mjs";
import { fontBook } from "./fonts.mjs";
import { lettering, only, palette } from "./ink.mjs";
import { drawing } from "./drawing.mjs";
import { choosePattern, pattern } from "./patterns.mjs";

// Our margins and preview masks are illustrations, never LinkedIn coordinates.
export const frames = {
  personal: {
    width: 1584,
    height: 396,
    max: 7999999,
    safe: [584, 44, 912, 300],
    mask: [82, 150, 460, 230],
  },
  company: {
    width: 1512,
    height: 256,
    max: 3000000,
    safe: [304, 30, 904, 196],
    mask: [46, 146, 212, 30],
  },
};
const layoutNames = ["signal", "verse", "tabs", "mosaic"];

function readSpec(input) {
  only(
    input,
    [
      "target",
      "layout",
      "name",
      "headline",
      "keywords",
      "url",
      "colors",
      "photo",
      "pattern",
      "art",
    ],
    "banner",
  );
  const { target = "personal", layout, keywords, url } = input;
  if (!Object.hasOwn(frames, target) || typeof target !== "string")
    throw new Error("choose personal or company");
  if (layout !== undefined && (typeof layout !== "string" || !layoutNames.includes(layout))) {
    throw new Error("choose signal, verse, tabs or mosaic");
  }
  if (
    !Array.isArray(input.pattern) ||
    input.pattern.length !== 3 ||
    new Set(input.pattern).size !== 3
  )
    throw new Error("choose three distinct pattern names in order");
  const patterns = input.pattern.map(choosePattern);
  const colors = palette(input.colors);
  const name = copy(input.name, "name");
  const headline = copy(input.headline, "headline", true);
  if (
    keywords !== undefined &&
    (url !== undefined || !Array.isArray(keywords) || !keywords.length || keywords.length > 3)
  ) {
    throw new Error("choose 1–3 keywords or one URL");
  }
  const details = keywords?.map((word, i) => copy(word, "keyword " + (i + 1))) ?? [];
  if (url !== undefined) {
    const address = copy(url, "url");
    const link = new URL(/^https?:\/\//iu.test(address) ? address : "https://" + address);
    if (/\s/u.test(address) || !link.hostname.includes(".") || link.username || link.password) {
      throw new Error("url needs one web address without spaces");
    }
    details.push(address);
  }
  const layouts = layout
    ? Array(3).fill(layout)
    : ["signal", "verse", keywords ? "tabs" : "mosaic"];
  return {
    frame: frames[target],
    name,
    headline,
    details,
    layouts,
    patterns,
    colors,
    art: input.art,
  };
}

// Custom art stays clear of the preview mask. Repeating decoration can run behind it.
function decorate({ frame, patterns, colors, art }, index, photo) {
  const company = frame === frames.company;
  const motif = patterns[index];
  function tile(box) {
    const [x, y, w, h] = box;
    return (photo ? rect(x, y, w, h, colors.background, 8) : "") + pattern(motif, colors, box);
  }
  const custom = art !== undefined;
  let svg = "";
  if (photo) {
    svg += tile([16, 16, 104, 104]);
  } else if (company) {
    svg += tile([12, 12, 124, 124]) + tile([148, 12, 124, 124]);
    if (!custom) svg += tile([1258, 12, 232, 232]);
  } else if (custom) {
    svg += tile([28, 16, 122, 122]) + tile([164, 16, 122, 122]) + tile([300, 16, 122, 122]);
  } else {
    svg += tile([16, 16, 252, 252]) + tile([292, 16, 252, 252]);
  }
  if (custom) {
    const box = company ? [1258, 12, 232, 232] : [436, 16, 122, 122];
    if (photo) svg += rect(...box, colors.background, 8);
    svg += drawing(art, box, "custom" + index, colors.accent);
  }
  return svg;
}

function draw(book, spec, layout, image, index, variation) {
  const { colors } = spec;
  const { frame, name, headline, details } = spec;
  const { background: bg, text: fg, accent } = colors;
  const [x, y, w, h] = frame.safe;
  const compact = frame === frames.company;
  const layer = lettering(book, frame, layout);
  let art = surface(frame, bg, image);
  art += decorate(spec, index, !!image);
  const center = compact || layout === "verse" || layout === "tabs";
  const inset = [0, 32, 16][variation];
  const left = x + inset,
    width = w - 2 * inset;
  const band = compact ? 46 : 68;
  const gap = compact ? 6 : 12;
  const base = y + h;
  const top = (layout === "mosaic" ? band + gap : band - gap) + variation * (compact ? 3 : 6);
  const headingY = y + top + gap;
  const edge = details.length ? base - band - gap : base;
  const common = { center, single: true, min: compact ? 22 : 26 };
  const reverseName = variation === 2 || (layout === "tabs" && !details.length);
  const reverseTitle = variation === 1;
  if (reverseName) art += rect(left - 12, y, width + 24, top, variation === 2 ? fg : accent, 6);
  if (reverseTitle) art += rect(left - 12, headingY, width + 24, edge - headingY, accent, 6);
  const hero = { color: reverseTitle ? bg : fg, center, min: compact ? 28 : 36 };
  const priority = layout === "mosaic";
  if (priority) {
    art += rect(left, y + top + gap / 2, width, 3, accent);
  } else if (layout === "signal") {
    art += rect(left - 22, y, 7, h, accent);
  } else if (layout === "verse") {
    const side = width * 0.12,
      rule = reverseName ? bg : accent;
    art +=
      rect(left, y + top / 2, side, 3, rule) +
      rect(left + width - side, y + top / 2, side, 3, rule);
  }
  const pad = layout === "verse" ? width * 0.14 : 0;
  layer.add("name", name, [left + pad, y, width - pad * 2, top], {
    ...common,
    color: reverseName ? bg : priority ? fg : accent,
    max: priority ? (compact ? 52 : 78) : compact ? 32 : 43,
  });
  layer.add("headline", headline, [left, headingY, width, edge - headingY], {
    ...hero,
    style: layout === "verse" ? "serif" : "sans",
    max: priority ? (compact ? 41 : 58) : (compact ? 74 : 110) - variation * 6,
  });
  if (details.length) {
    const strip = layout === "tabs";
    const terms = strip ? details : [details.join("   /   ")];
    const slot = width / terms.length;
    terms.forEach((term, i) => {
      const x0 = left + slot * i;
      if (strip) art += rect(x0 + 4, base - band, slot - 8, band, i % 2 ? fg : accent, 6);
      const padding = strip ? 14 : 0;
      layer.add(
        "detail " + (i + 1),
        term,
        [x0 + padding, base - band + 2, slot - 2 * padding, band - 4],
        { ...common, color: strip ? bg : accent, max: compact ? 29 : 39 },
      );
    });
  }
  return art + layer.finish();
}

export function preview(frame, showMargins) {
  const {
    width,
    height,
    safe: [x, y, w, h],
    mask: [mx, my, size, r],
  } = frame;
  const shape =
    frame === frames.company
      ? `rect x="${mx}" y="${my}" width="${size}" height="${size}" rx="${r}"`
      : `circle cx="${mx + r}" cy="${my + r}" r="${r}"`;
  const mask = `<${shape} fill="#475469" fill-opacity=".62" stroke="white" stroke-width="6"/>`;
  if (!showMargins) return mask;
  const red = "#EE3B58";
  return (
    '<g opacity=".42">' +
    rect(0, 0, x, height, red) +
    rect(x + w, 0, width - x - w, height, red) +
    rect(x, 0, w, y, red) +
    rect(x, y + h, w, height - y - h, red) +
    "</g>" +
    mask +
    `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" fill="none" stroke="#18D9AB" stroke-width="4" stroke-dasharray="16 9"/>`
  );
}

export function banner(input, dir, write) {
  const spec = readSpec(input);
  const { frame, layouts } = spec;
  const { width, height, max } = frame;
  const book = fontBook();
  const image = background(dir, input.photo, frame);
  const banners = layouts.map((layout, i) =>
    draw(book, spec, layout, image, i, input.layout ? i : 0),
  );
  const sizes = banners.map((body, i) => {
    const file = "banner-" + (i + 1) + ".png";
    if (!write && statSync(join(dir, file)).size > max)
      throw new Error(file + " exceeds " + max + " bytes");
    const { bytes } = png(dir, file, width, height, body, write);
    if (bytes > max) throw new Error(file + " exceeds " + max + " bytes");
    return bytes;
  });
  png(dir, "banner-safe-area.png", width, height, banners[0] + preview(frame, true), write);
  const sheetWidth = width * 1.5 + 64,
    sheetHeight = height / 2 + 32;
  const sheet =
    rect(0, 0, sheetWidth, sheetHeight, "#DADEE3") +
    banners
      .map(
        (body, i) =>
          `<svg x="${16 + i * (width / 2 + 16)}" y="16" width="${width / 2}" height="${height / 2}" viewBox="0 0 ${width} ${height}" overflow="hidden">` +
          body +
          preview(frame, false) +
          "</svg>",
      )
      .join("");
  png(dir, "overview.png", sheetWidth, sheetHeight, sheet, write);
  console.log(
    `OK ${write ? "wrote" : "verified"} ${layouts.join(", ")} at ${width}x${height}, ${sizes.join(", ")} bytes, margins and previews`,
  );
}
