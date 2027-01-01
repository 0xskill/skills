import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { raster, rect } from "./art.mjs";

// Only accept local raster originals. Read dimensions before passing bytes to the decoder.
function dimensions(bytes) {
  if (
    bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
    bytes.toString("ascii", 12, 16) === "IHDR"
  ) {
    return ["png", bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let at = 2;
    while (at < bytes.length && bytes[at] === 255) {
      while (bytes[at] === 255) at++;
      const marker = bytes[at++];
      if (marker === 218 || marker === 217) break;
      const size = bytes.readUInt16BE(at);
      if (size < 2 || at + size > bytes.length) break;
      if ([192, 193, 194].includes(marker) && size >= 8) {
        return ["jpeg", bytes.readUInt16BE(at + 5), bytes.readUInt16BE(at + 3)];
      }
      at += size;
    }
  }
  throw new Error("photo needs a PNG or standard JPEG");
}

export function background(dir, name, frame) {
  if (name === undefined) return "";
  if (
    typeof name !== "string" ||
    !/^[^./\\:][^/\\:]*\.(?:png|jpe?g)$/iu.test(name) ||
    /^(?:overview|banner-.+)\.png$/iu.test(name)
  ) {
    throw new Error("photo needs its own PNG or JPEG filename next to banner.json");
  }
  const path = join(dir, name);
  const file = lstatSync(path);
  if (!file.isFile() || file.size > 30000000)
    throw new Error("photo needs a local file up to 30 MB");
  const bytes = readFileSync(path);
  const [mime, w, h] = dimensions(bytes);
  const { width, height } = frame;
  if (w < width || h < height || w * h > 40000000) {
    throw new Error(
      `photo is ${w}x${h}. Supply at least ${width}x${height}, at most 40 megapixels`,
    );
  }
  const href = "data:image/" + mime + ";base64," + bytes.toString("base64");
  const svg = `<image width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" xlink:href="${href}"/>`;
  const { pixels } = raster(width, height, svg);
  if (!pixels.some((v, i) => i % 4 === 3 && v))
    throw new Error("photo is transparent or could not be decoded");
  return svg;
}

export function surface(frame, color, image) {
  const {
    width,
    height,
    safe: [x, , w],
  } = frame;
  const base = rect(0, 0, width, height, color);
  if (!image) return base;
  // A solid panel guarantees the same contrast over any photograph.
  return base + image + rect(x - 28, 0, w + 56, height, color);
}
