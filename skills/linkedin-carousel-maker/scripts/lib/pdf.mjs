import { deflateSync } from "node:zlib";
import { copy } from "./files.mjs";

const header = Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n% render-carousel.mjs\n", "latin1");
const foreign = "这个 PDF 不是 render-carousel.mjs 写的。请用 carousel.json 重新生成并检查。";

// The same rectangle drives the painted link and its PDF hit area.
export const linkBox = (height) => [76, height - 192, 928, 126];
export function secureUrl(value, label) {
  const error = label + " url needs an https:// address without spaces or credentials";
  if (typeof value !== "string" || !/^https:\/\/[^/?#\\\s]/u.test(value) || /[\s\\]/u.test(value))
    throw new Error(error);
  const raw = copy(value, label + " url");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(error);
  }
  if (url.username || url.password || !url.hostname) throw new Error(error);
  return raw;
}

// PDF URI actions take ASCII. Hex encoding keeps parentheses and delimiters inert.
function uri(value) {
  return /[^\x20-\x7e]/u.test(value) ? new URL(value).href : value;
}
function annotation(height, url) {
  if (url === undefined) return "";
  const [x, y, w, h] = linkBox(height);
  const rect = [x, height - y - h, x + w, height - y].join(" ");
  const hex = ascii(uri(url)).toString("hex");
  return ` /Annots [<< /Type /Annot /Subtype /Link /Rect [${rect}] /Border [0 0 0] /A << /S /URI /URI <${hex}> >> >>]`;
}

const limit = 100000000;
const ascii = (text) => Buffer.from(text, "ascii");
const pageId = (i) => 3 + i * 3;
const kids = (count) => Array.from({ length: count }, (_, i) => pageId(i) + " 0 R").join(" ");

function compressedRGB(pixels) {
  // Every design starts with an opaque full-page fill.
  const rgb = Buffer.allocUnsafe((pixels.length / 4) * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 4) {
    rgb[j++] = pixels[i];
    rgb[j++] = pixels[i + 1];
    rgb[j++] = pixels[i + 2];
  }
  return deflateSync(rgb);
}

// Keep only compressed images between pages. All offsets and lengths count bytes.
export function document(width, height, count) {
  const parts = [],
    offsets = [0];
  let length = 0;
  function append(bytes) {
    length += bytes.length;
    if (length > limit) throw new Error("carousel.pdf exceeds 100 MB");
    parts.push(bytes);
  }
  function object(body, stream) {
    const id = offsets.length;
    offsets.push(length);
    append(ascii(`${id} 0 obj\n<< ${body}`));
    if (stream) {
      append(ascii(` /Length ${stream.length} >>\nstream\n`));
      append(stream);
      append(ascii("\nendstream"));
    } else {
      append(ascii(" >>"));
    }
    append(ascii("\nendobj\n"));
  }

  append(header);
  object("/Type /Catalog /Pages 2 0 R");
  object(`/Type /Pages /Count ${count} /Kids [${kids(count)}]`);
  const box = `/MediaBox [0 0 ${width} ${height}]`;
  return {
    add(pixels, url) {
      const id = offsets.length;
      object(
        `/Type /Page /Parent 2 0 R ${box} /Resources << /XObject << /Art ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R${annotation(height, url)}`,
      );
      object(
        `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode`,
        compressedRGB(pixels),
      );
      object("", ascii(`q\n${width} 0 0 ${height} 0 0 cm\n/Art Do\nQ`));
    },
    finish() {
      const start = length;
      const rows = offsets
        .slice(1)
        .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
        .join("");
      append(
        ascii(
          `xref\n0 ${offsets.length}\n0000000000 65535 f \n${rows}` +
            `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`,
        ),
      );
      return Buffer.concat(parts, length);
    },
  };
}

// Inspect this writer's flat page tree via xref. Never search compressed pixels for PDF tokens.
export function inspectPDF(bytes, width, height, pages) {
  const count = pages.length;
  if (bytes.length > limit) throw new Error("carousel.pdf exceeds 100 MB");
  const start = /startxref\n(\d+)\n%%EOF\n$/u.exec(bytes.subarray(-64).toString("latin1"));
  if (!start || !bytes.subarray(0, header.length).equals(header)) throw new Error(foreign);
  const xref = Number(start[1]);
  const lines = bytes.toString("latin1", xref).split("\n");
  if (lines[0] !== "xref") throw new Error(foreign);
  function get(id) {
    const offset = Number(lines[id + 2]?.slice(0, 10));
    const object = bytes.toString("latin1", offset, offset + 8192).split("\n", 2);
    if (object[0] !== id + " 0 obj" || !object[1])
      throw new Error("PDF is damaged. Regenerate it with render-carousel.mjs");
    return object[1];
  }
  const tree = /^<< \/Type \/Pages \/Count (\d+) \/Kids \[(.*)\] >>$/u.exec(get(2));
  if (!tree || Number(tree[1]) !== count || count > 300 || tree[2] !== kids(count)) {
    throw new Error("PDF page count must match JSON and be at most 300");
  }
  if (lines[1] !== "0 " + pageId(count)) throw new Error(foreign);
  for (let i = 0; i < count; i++) {
    const id = pageId(i);
    const page = get(id);
    const field = pages[i].url;
    const expected = field === undefined ? undefined : uri(secureUrl(field, "page " + (i + 1)));
    const matches = [...page.matchAll(/\/URI <([0-9a-f]+)>/gu)];
    const target =
      matches.length === 1 ? Buffer.from(matches[0][1], "hex").toString("latin1") : undefined;
    if (
      target !== expected ||
      page.includes("/Annots") !== (expected !== undefined) ||
      (expected !== undefined && !page.endsWith(annotation(height, field) + " >>"))
    ) {
      throw new Error(
        "PDF page " + (i + 1) + " link must match its url in carousel.json. Regenerate the PDF",
      );
    }
    if (
      !page.startsWith("<< /Type /Page ") ||
      !page.includes(`/MediaBox [0 0 ${width} ${height}]`) ||
      !get(id + 1).includes(`/Subtype /Image /Width ${width} /Height ${height} `)
    ) {
      throw new Error("PDF page " + (i + 1) + " has inconsistent dimensions");
    }
  }
}
