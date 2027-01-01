// Resolve local faces. Only in-memory glyphs enter the SVG.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, parse, resolve } from "node:path";

const require = createRequire(resolve(".linkedin-render", "index.cjs"));
export function dependency(name, version) {
  try {
    return require(name);
  } catch (error) {
    throw new Error(
      `Install ${name}@${version} in .linkedin-render (see SKILL.md). ${error.message.split("\n")[0]}`,
    );
  }
}

const mac = {
  mono: ["Menlo.ttc", "Menlo-Regular"],
  sans: ["Supplemental/Arial Bold.ttf"],
  serif: ["Supplemental/Georgia Bold.ttf"],
  zh: ["Hiragino Sans GB.ttc", "HiraginoSansGB-W6"],
  ja: ["ヒラギノ角ゴシック W6.ttc", "HiraginoSans-W6"],
  ko: ["AppleSDGothicNeo.ttc", "AppleSDGothicNeo-Bold"],
  emoji: ["Apple Color Emoji.ttc", "AppleColorEmoji"],
};
const linux = {
  mono: ["truetype/dejavu/DejaVuSansMono.ttf"],
  sans: ["truetype/dejavu/DejaVuSans-Bold.ttf"],
  serif: ["truetype/dejavu/DejaVuSerif-Bold.ttf"],
  zh: ["opentype/noto/NotoSansCJK-Bold.ttc", "NotoSansCJKsc-Bold"],
  ja: ["opentype/noto/NotoSansCJK-Bold.ttc", "NotoSansCJKjp-Bold"],
  ko: ["opentype/noto/NotoSansCJK-Bold.ttc", "NotoSansCJKkr-Bold"],
  emoji: ["truetype/dejavu/DejaVuSans.ttf"],
};
const windows = {
  mono: ["consola.ttf"],
  sans: ["arialbd.ttf"],
  serif: ["georgiab.ttf"],
  zh: ["msyhbd.ttc"],
  ja: ["YuGothB.ttc"],
  ko: ["malgunbd.ttf"],
  emoji: ["seguisym.ttf"],
};

function system() {
  const root = parse(process.execPath).root;
  if (process.platform === "darwin") return [join(root, "System/Library/Fonts"), mac];
  if (process.platform === "win32") return [join(process.env.SystemRoot, "Fonts"), windows];
  return [join(root, "usr/share/fonts"), linux];
}

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
const emoji = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u20E3\uFE0F]/u;
const cjk =
  /[\p{Script=Han}\p{Script=Kana}\p{Script=Hira}\p{Script=Hangul}\u3000-\u303F\uFF01-\uFF60]/u;

function outline(font, cluster, isEmoji) {
  const { glyphs, positions } = font.layout(cluster);
  if (!glyphs.length || glyphs.some((g) => g.id === 0)) return null;
  if (isEmoji && glyphs.length !== 1) return null;
  if (glyphs[0].type === "SBIX") {
    const image = glyphs[0].getImageForSize(128);
    if (image?.type !== "png ") return null;
    const url = "data:image/png;base64," + Buffer.from(image.data).toString("base64");
    return {
      advance: 1.12,
      top: 0.88,
      bottom: 0.14,
      svg: `<image x=".05" y="-.88" width="1.02" height="1.02" xlink:href="${url}"/>`,
    };
  }
  const em = font.unitsPerEm;
  let x = 0,
    left = 0,
    right = 0,
    top = 0,
    bottom = 0;
  let paths = "";
  for (const [i, glyph] of glyphs.entries()) {
    const { xAdvance, xOffset, yOffset } = positions[i];
    const d = glyph.path.toSVG();
    if (!d) return null;
    const { minX, maxX, minY, maxY } = glyph.bbox;
    left = Math.min(left, x + xOffset + minX);
    right = Math.max(right, x + xOffset + maxX);
    top = Math.max(top, yOffset + maxY);
    bottom = Math.max(bottom, -yOffset - minY);
    paths += `<path transform="translate(${x + xOffset} ${yOffset})" d="${d}"/>`;
    x += xAdvance;
  }
  // Include overhang so adjacent ink stays inside the measured advance.
  const advance = (Math.max(x, right) - left) / em;
  if (!(advance > 0 && top + bottom > 0)) return null;
  return {
    advance,
    top: top / em,
    bottom: bottom / em,
    svg: `<g transform="scale(${1 / em} ${-1 / em}) translate(${-left} 0)">${paths}</g>`,
  };
}

export function fontBook() {
  const fontkit = dependency("fontkit", "2.0.4");
  const [dir, files] = system();
  const faces = new Map(),
    glyphs = new Map();
  function face(style) {
    if (!faces.has(style)) {
      const [file, name] = files[style];
      const path = join(dir, file);
      const data = existsSync(path) ? fontkit.openSync(path, name) : null;
      faces.set(style, data?.fonts?.[0] ?? data);
    }
    return faces.get(style);
  }

  return (text, style, label) => {
    const mono = style === "mono";
    const fixed = mono ? face("mono") : null;
    if (mono && !fixed)
      throw new Error(
        label + " needs a system monospace font. Install " + files.mono[0] + " (see rendering.md)",
      );
    const cell = mono ? fixed.glyphForCodePoint(32).advanceWidth / fixed.unitsPerEm : 0;
    const locale = /[\p{Script=Hira}\p{Script=Kana}]/u.test(text)
      ? "ja"
      : /\p{Script=Hangul}/u.test(text)
        ? "ko"
        : "zh";
    return Array.from(segmenter.segment(text), ({ segment: char }) => {
      if (char === "\n") return { char, advance: 0 };
      if (/\s/u.test(char)) return { char: " ", advance: mono ? cell : 0.3 };
      const pictorial = emoji.test(char);
      const script = /\p{Script=Hangul}/u.test(char) ? "ko" : locale;
      const styles = pictorial
        ? ["emoji"]
        : cjk.test(char)
          ? [script, "zh", "ja", "ko"]
          : mono
            ? ["mono"]
            : [style, "sans", script];
      for (const key of new Set(styles)) {
        const id = key + char;
        if (!glyphs.has(id)) {
          const font = face(key);
          glyphs.set(id, font && outline(font, char, pictorial));
        }
        const glyph = glyphs.get(id);
        if (glyph && mono) {
          const advance = cell * (key === "mono" ? 1 : 2);
          const scale = Math.min(1, advance / glyph.advance);
          const dx = (advance - glyph.advance * scale) / 2;
          return {
            char,
            ...glyph,
            advance,
            svg: `<g transform="translate(${dx} 0) scale(${scale} 1)">${glyph.svg}</g>`,
          };
        }
        if (glyph) return { char, ...glyph };
      }
      const kind = pictorial ? "emoji" : "glyph";
      throw new Error(
        `${label}: unsupported ${kind} “${char}”. Check system fonts or agree on a replacement`,
      );
    });
  };
}
