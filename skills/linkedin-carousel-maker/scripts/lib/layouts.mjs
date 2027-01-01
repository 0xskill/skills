import { rect } from "./art.mjs";
import { mix } from "./colors.mjs";
import { drawing } from "./drawing.mjs";
import { copy } from "./files.mjs";
import { icon } from "./icons.mjs";
import { lettering, only } from "./ink.mjs";
import { pattern } from "./patterns.mjs";
import { linkBox, secureUrl } from "./pdf.mjs";

const fields = {
  cover: ["headline", "body", "composition"],
  points: ["headline", "items"],
  step: ["headline", "value", "body"],
  compare: ["headline", "first", "second"],
  code: ["headline", "lines", "body"],
  tree: ["headline", "rows", "highlight", "body"],
  table: ["headline", "rows", "highlight"],
  checks: ["headline", "items"],
  quote: ["quote", "source"],
  stat: ["value", "body"],
  closing: ["headline", "body"],
};
export const middleLayouts = Object.keys(fields).filter(
  (name) => !["cover", "closing"].includes(name),
);

function range(value, lo, hi, label) {
  if (!Array.isArray(value) || value.length < lo || value.length > hi)
    throw new Error(label + " needs " + lo + "–" + hi + " entries");
}
function highlight(value, rows, columns, label) {
  if (value === undefined) return () => false;
  const cell = Array.isArray(value);
  const [r, c] = cell ? value : [value];
  if (
    !Number.isInteger(r) ||
    r < 1 ||
    r > rows ||
    (cell && (!columns || value.length !== 2 || !Number.isInteger(c) || c < 1 || c > columns))
  )
    throw new Error(label + " highlight must point to an existing row or cell, counting from 1");
  return (row, col) => row + 1 === r && (!cell || col + 1 === c);
}

// Read paths in display order. An open folder owns all deeper rows up to its next sibling.
function treeRows(rows, label) {
  range(rows, 1, 8, label + " rows");
  const open = [],
    seen = new Set();
  return rows.map((row, i) => {
    const path = copy(row, label + " row " + (i + 1));
    const folder = path.endsWith("/");
    const key = folder ? path.slice(0, -1) : path;
    const parts = key.split("/");
    const name = parts.pop();
    const depth = parts.length;
    if (!name || [...parts, name].some((p) => !p || p === "." || p === "..") || seen.has(key))
      throw new Error(label + " needs distinct file or folder paths");
    if ((i === 0 && (!folder || depth)) || (i > 0 && !depth) || parts.some((p, d) => open[d] !== p))
      throw new Error(
        label + " start with one root folder and list each parent before its children",
      );
    open.length = depth;
    if (folder) open.push(name);
    seen.add(key);
    return { name: name + (folder ? "/" : ""), folder, depth };
  });
}

export function pageDesign(book, frame, page, n, total, credit, colors, motif) {
  const label = "page " + n;
  const { layout, body, headline } = page;
  if (!Object.hasOwn(fields, layout)) throw new Error(label + " unknown layout");
  only(page, ["layout", "url", "icon", "art", ...fields[layout]], label);
  if (page.icon !== undefined && page.art !== undefined)
    throw new Error(label + " choose icon or art for the illustration");
  const { height: h } = frame;
  const tall = h > 1080;
  const { background: bg, text: fg, accent: pop } = colors;
  const line = mix(bg, fg, 0.3);
  const url = page.url === undefined ? undefined : secureUrl(page.url, label);
  const top = 152,
    bottom = url ? h - 222 : h - 68,
    space = bottom - top;
  const x = 76,
    w = 928;
  const layer = lettering(book, frame, label);
  let art = rect(0, 0, 1080, h, bg);
  const transcript = [];
  const add = (field, value, box, max, options = {}) =>
    layer.add(field, value, box, { max, min: 48, color: fg, accent: pop, ...options });
  function type(...args) {
    transcript.push(add(...args));
  }
  function motifAt(a, b, size) {
    art += pattern(motif, colors, [a, b, size, size]);
  }
  const custom = page.art !== undefined || page.icon !== undefined;
  function illustration(a, b, size) {
    if (page.art !== undefined) art += drawing(page.art, [a, b, size, size], "art" + n, pop);
    else if (page.icon !== undefined) art += icon(page.icon, a, b, size, pop);
    else motifAt(a, b, size);
  }
  // Header, progress rule and link bar stay outside all content boxes.
  const small = { single: true, min: 30, accent: undefined };
  art += rect(x, 118, w, 4, line) + rect(x, 116, (w * n) / total, 8, pop);
  motifAt(x, 52, 46);
  if (credit !== undefined) type("credit", credit, [x + 64, 49, 668, 54], 36, small);
  type("position", n + " / " + total, [x + w - 190, 49, 190, 54], 35, {
    ...small,
    center: true,
    color: pop,
  });

  function heading() {
    const band = Math.round(space * 0.255);
    const size = Math.min(180, band - 10);
    type("headline", headline, [x, top, w - (custom ? size + 30 : 0), band], tall ? 111 : 96);
    if (custom) illustration(x + w - size, top + (band - size) / 2, size);
    return top + band + 32;
  }
  function withCaption(y) {
    if (body === undefined) return bottom;
    return bottom - Math.round((bottom - y) * 0.24);
  }
  function caption(end) {
    if (body !== undefined)
      type("body", body, [x, end + 16, w, bottom - end - 16], 52, { min: 40 });
  }
  function rowBox(i, count, y) {
    const slot = (bottom - y) / count;
    const start = y + i * slot;
    if (i) art += rect(x, start - 1, w, 2, line);
    return [start, slot];
  }

  switch (layout) {
    case "cover": {
      const { composition = "crown" } = page;
      const hasBody = body !== undefined;
      const bodyH = hasBody ? Math.round(space * 0.24) : 0;
      const end = bottom - bodyH;
      if (composition === "base") {
        const divide = top + Math.round(space * 0.54);
        type("headline", headline, [x, top, w, divide - top - 24], 158);
        const size = Math.min(390, bottom - divide);
        illustration(x + w - size, bottom - size, size);
        art += rect(x, divide, 160, 12, pop);
        if (hasBody) type("body", body, [x, divide + 42, w - size - 42, bottom - divide - 42], 68);
        else motifAt(x, divide + 48, Math.min(194, bottom - divide - 48));
        break;
      }
      if (composition === "split") {
        const size = Math.min(356, end - top - 20);
        const height = end - top - 20;
        const count = height > size * 1.85 ? 2 : 1;
        const side = count === 2 ? Math.min(size, (height - 26) / 2) : size;
        const y = top + (height - side * count - (count - 1) * 26) / 2;
        illustration(x + w - size + (size - side) / 2, y, side);
        if (count === 2) motifAt(x + w - size + (size - side) / 2, y + side + 26, side);
        type("headline", headline, [x, top, w - size - 36, height], 142, { balance: 0.72 });
      } else if (composition === "poster") {
        const size = Math.round((end - top) * 0.43);
        illustration((1080 - size) / 2, end - size - 10, size);
        type("headline", headline, [x, top, w, end - top - size - 34], 145, {
          center: true,
          style: "serif",
        });
      } else if (composition === "crown") {
        const size = Math.min(210, Math.round((end - top) * 0.34));
        for (let i = 0; i < 4; i++) {
          const a = x + (i * (w - size)) / 3;
          if (i === 3) illustration(a, top, size);
          else motifAt(a, top, size);
        }
        type("headline", headline, [x, top + size + 24, w, end - top - size - 44], 148);
      } else throw new Error(label + " composition needs crown, split, poster or base");
      if (hasBody) {
        if (composition !== "poster") art += rect(x, end, 144, 10, pop);
        type("body", body, [x, end + 24, w, bodyH - 24], 65, { center: composition === "poster" });
      }
      break;
    }
    case "points": {
      const start = heading();
      range(page.items, 2, 4, label + " items");
      page.items.forEach((item, i) => {
        const [y, slot] = rowBox(i, page.items.length, start);
        art += rect(x, y + slot / 2 - 14, 42, 28, pop, 14);
        type("item " + (i + 1), item, [x + 74, y + 14, w - 74, slot - 28], 69, { group: "list" });
      });
      break;
    }
    case "step": {
      const band = Math.round(space * 0.35);
      art += rect(x, top, w, band, fg, 28);
      const size = Math.min(186, band - 56);
      const a = x + w - size - 36;
      art += rect(a, top + (band - size) / 2, size, size, bg, 22);
      if (custom) illustration(a + 16, top + (band - size) / 2 + 16, size - 32);
      else art += icon("arrow", a + 20, top + (band - size) / 2 + 20, size - 40, pop);
      type("value", page.value, [x + 32, top + 15, w - size - 100, band - 30], 255, {
        min: 96,
        single: true,
        color: bg,
        accent: undefined,
      });
      const y = top + band + 26,
        divide = (y + bottom) / 2;
      type("headline", headline, [x, y, w, divide - y - 10], 104);
      type("body", body, [x, divide + 10, w, bottom - divide - 10], 65);
      break;
    }
    case "compare": {
      const start = heading();
      const block = (bottom - start - 24) / 2;
      for (const [i, key] of ["first", "second"].entries()) {
        const y = start + i * (block + 24);
        const ink = i ? pop : fg;
        art +=
          rect(x, y, w, block, ink, 20) +
          rect(x + 5, y + 5, w - 10, block - 10, bg, 16) +
          rect(x + 28, y + 34, 9, block - 68, ink, 4);
        type(key, page[key], [x + 68, y + 24, w - 100, block - 48], 70, { group: "compare" });
      }
      break;
    }
    case "code": {
      const y = heading(),
        end = withCaption(y);
      range(page.lines, 1, 8, label + " lines");
      const lines = page.lines.map((line, i) => {
        if (typeof line !== "string" || /[\r\n]|\s$/u.test(line))
          throw new Error(label + " supply separate code lines without trailing spaces");
        if (line === "") return line;
        copy(line.replace(/^ +/u, ""), label + " line " + (i + 1));
        return line;
      });
      // Preserve indentation even on the first line. Syntax (including braces) is literal.
      type("lines", lines.join("\n"), [x + 28, y + 52, w - 56, end - y - 80], 55, {
        style: "mono",
        indent: true,
        onMeasure(inkHeight) {
          const inset = Math.max(0, Math.floor((end - y - inkHeight - 172) / 2));
          art +=
            rect(x, y + inset, w, end - y - inset * 2, "#121B2D", 24) +
            rect(x + 30, y + inset + 24, 78, 8, "#88E6C3", 4);
        },
        color: "#F2F7FF",
        accent: undefined,
        min: 34,
      });
      caption(end);
      break;
    }
    case "tree": {
      const y = heading(),
        end = withCaption(y);
      const rows = treeRows(page.rows, label);
      const selected = highlight(page.highlight, rows.length, 0, label);
      const slot = Math.min(156, (end - y) / rows.length);
      const origin = y + (end - y - slot * rows.length) / 2;
      const indent = 64;
      const centers = [];
      rows.forEach(({ name, folder, depth }, i) => {
        const start = origin + i * slot,
          cy = start + slot / 2;
        const left = x + 16 + depth * indent;
        const size = Math.min(52, slot - 14);
        const active = selected(i);
        if (active) art += rect(left - 14, start + 2, x + w - left + 14, slot - 4, pop, 12);
        if (depth) {
          const ax = left - indent + 26;
          art += `<path d="M${ax} ${centers[depth - 1] + size / 2 + 4} V${cy} H${left - 15}" stroke="${fg}" stroke-width="3" fill="none"/>`;
        }
        centers[depth] = cy;
        art += icon(
          folder ? "folder" : "file",
          left + (52 - size) / 2,
          cy - size / 2,
          size,
          active ? bg : pop,
        );
        const text = add(
          "row " + (i + 1),
          name,
          [left + 70, start + 6, x + w - left - 86, slot - 12],
          rows.length < 4 ? 68 : 52,
          { min: 34, style: "mono", color: active ? bg : fg, accent: undefined, group: "tree" },
        );
        transcript.push("  ".repeat(depth) + text);
      });
      caption(end);
      break;
    }
    case "table": {
      const y = heading(),
        rows = page.rows;
      range(rows, 2, 5, label + " rows");
      range(rows[0], 2, 4, label + " columns");
      const columns = rows[0].length;
      const selected = highlight(page.highlight, rows.length, columns, label);
      const width = w / columns,
        height = (bottom - y) / rows.length;
      art += rect(x - 2, y - 2, w + 4, bottom - y + 4, fg);
      rows.forEach((row, i) => {
        if (!Array.isArray(row) || row.length !== columns)
          throw new Error(label + " keep the same column count");
        const cells = row.map((cell, j) => {
          const a = x + j * width,
            b = y + i * height;
          const active = selected(i, j),
            reverse = active || i === 0;
          art += rect(a + 1, b + 1, width - 2, height - 2, active ? pop : i === 0 ? fg : bg);
          return add(
            "cell " + (i + 1) + "," + (j + 1),
            cell,
            [a + 16, b + 10, width - 32, height - 20],
            53,
            { min: 34, group: "table", color: reverse ? bg : fg, accent: undefined },
          );
        });
        transcript.push(cells.join(" | "));
      });
      break;
    }
    case "checks": {
      const start = heading();
      range(page.items, 1, 5, label + " items");
      page.items.forEach((item, i) => {
        const key = "item " + (i + 1);
        only(item, ["ok", "text", "detail"], label + " " + key);
        if (typeof item.ok !== "boolean") throw new Error(label + " " + key + " needs boolean ok");
        const [y, slot] = rowBox(i, page.items.length, start);
        const size = Math.min(76, slot - 20);
        const a = x + 4,
          b = y + (slot - size) / 2;
        art +=
          rect(a, b, size, size, item.ok ? pop : fg, size / 2) +
          icon(item.ok ? "check" : "cross", a + size * 0.18, b + size * 0.18, size * 0.64, bg);
        const detail = item.detail !== undefined;
        const divide = detail ? y + slot * 0.51 : y + slot;
        const text = add(key, item.text, [x + 108, y + 8, w - 108, divide - y - 14], 64, {
          min: 42,
          group: "checks",
        });
        transcript.push((item.ok ? "✓ " : "✗ ") + text);
        if (detail)
          type(
            key + " detail",
            item.detail,
            [x + 108, divide, w - 108, y + slot - divide - 8],
            46,
            { min: 34, group: "details" },
          );
      });
      break;
    }
    case "quote": {
      const size = Math.round(space * 0.2);
      if (custom) illustration(x + w - size, top, size);
      for (const dx of [0, 96])
        art += `<path transform="translate(${x + dx} ${top + 6}) scale(${Math.min(1, size / 132)})" d="M80 0Q0 8 0 82V124H70V56H38Q42 30 80 25Z" fill="${pop}"/>`;
      const split = bottom - Math.round(space * 0.21);
      type("quote", page.quote, [x, top + size + 12, w, split - top - size - 36], 98, {
        style: "serif",
      });
      art += rect(x, split, 152, 8, pop);
      type("source", page.source, [x, split + 24, w, bottom - split - 24], 54, { min: 36 });
      break;
    }
    case "stat": {
      if (typeof page.value !== "string" || !/[\p{N}]/u.test(page.value))
        throw new Error(label + " supply the buyer's number as text");
      const divide = top + Math.round(space * 0.57);
      if (custom) illustration(x + w - 156, top, 156);
      type("value", page.value, [x, top, w - (custom ? 180 : 0), divide - top - 24], 340, {
        color: pop,
        min: 96,
        accent: undefined,
        center: !custom,
      });
      art += rect(x, divide, w, 5, fg);
      type("body", body, [x, divide + 30, w, bottom - divide - 30], 78, { center: true });
      break;
    }
    case "closing": {
      const size = Math.round(space * 0.3);
      illustration((1080 - size) / 2, top, size);
      const split = body === undefined ? bottom : bottom - Math.round(space * 0.3);
      type("headline", headline, [x, top + size + 18, w, split - top - size - 30], 126, {
        center: true,
      });
      if (body !== undefined)
        type("body", body, [x, split + 10, w, bottom - split - 10], 63, { center: true });
      break;
    }
  }
  if (url) {
    const [a, b, width, height] = linkBox(h);
    art += rect(a, b, width, height, pop, 24) + icon("link", a + 22, b + 34, 58, bg);
    type("url", url, [a + 98, b + 10, width - 122, height - 20], 42, {
      min: 30,
      color: bg,
      accent: undefined,
      center: true,
    });
  }
  return { svg: art + layer.finish(), text: transcript.join("\n") };
}
