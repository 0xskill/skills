#!/usr/bin/env node
import assert from "node:assert/strict";
import { isMain, text } from "./lib/draft.mjs";

const HELP = [
  'node scripts/format-text.mjs --bold "short phrase"',
  "Use --bold, --italic, --bold-italic, --monospace or --plain. Also accepts --self-test.",
  "Prints just the conversion. ASCII A-Z and a-z have all four styles.",
  "0-9 change for bold and monospace only. Other input is preserved.",
  "Our caution: mathematical symbols can be difficult to read aloud or search.",
  "Keep plain copy and recount the final post with check-posts.mjs.",
].join("\n");

// Uppercase, lowercase and digit offsets in Mathematical Alphanumeric Symbols.
// The italic small h lives in Letterlike Symbols instead of the unassigned U+1D455.
const styles = new Map();
const reverse = new Map();
for (const [name, upper, lower, digit] of [
  ["--bold", 0x1d400, 0x1d41a, 0x1d7ce],
  ["--italic", 0x1d434, 0x1d44e, null],
  ["--bold-italic", 0x1d468, 0x1d482, null],
  ["--monospace", 0x1d670, 0x1d68a, 0x1d7f6],
]) {
  const table = new Map();
  for (const [start, base, length] of [
    [65, upper, 26],
    [97, lower, 26],
    [48, digit, 10],
  ]) {
    if (base === null) continue;
    for (let i = 0; i < length; i++) {
      const letter = String.fromCharCode(start + i);
      const symbol = String.fromCodePoint(base + i === 0x1d455 ? 0x210e : base + i);
      table.set(letter, symbol);
      reverse.set(symbol, letter);
    }
  }
  styles.set(name, table);
}

function convert(value, table) {
  return Array.from(value, (ch) => table.get(ch) ?? ch).join("");
}

export function plain(value) {
  return convert(value, reverse);
}

function format(mode, value) {
  if (mode === "--plain") return plain(value);
  if (!styles.has(mode)) throw new Error(HELP);
  return convert(value, styles.get(mode));
}

function selfTest() {
  const input = "Ahz 09!";
  assert.equal(format("--bold", input), "𝐀𝐡𝐳 𝟎𝟗!");
  assert.equal(format("--italic", input), "𝐴ℎ𝑧 09!");
  assert.equal(format("--bold-italic", input), "𝑨𝒉𝒛 09!");
  assert.equal(format("--monospace", input), "𝙰𝚑𝚣 𝟶𝟿!");
  assert.equal(format("--plain", "𝐀ℎ𝒛𝟶𝟗"), "Ahz09");
  const unchanged = "éΩ猫한🙂—！？#&²";
  for (const mode of styles.keys()) {
    const all = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const output = format(mode, all);
    assert.equal(plain(output), all);
    assert.equal(format(mode, unchanged), unchanged);
    assert.equal(plain(unchanged), unchanged);
    assert.equal(Array.from(output).length, all.length);
    assert.ok(output.length > all.length);
  }
  assert.throws(() => format("--other", "x"));
  console.log("OK format-text self-test");
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  try {
    if (args.length === 1 && args[0] === "--self-test") selfTest();
    else if (args.length === 1 && args[0] === "--help") console.log(HELP);
    else if (args.length === 2) console.log(format(args[0], text(args[1], "phrase", true)));
    else throw new Error(HELP);
  } catch (error) {
    console.error("FIX " + error.message);
    process.exitCode = 1;
  }
}
