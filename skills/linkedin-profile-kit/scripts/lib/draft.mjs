import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

export function isMain(url) {
  return Boolean(process.argv[1]) && url === pathToFileURL(process.argv[1]).href;
}

export function text(value, field, multiline = false) {
  if (typeof value !== "string" || !value.trim()) throw new Error(field + " needs text");
  const s = value.replace(/\r\n?/gu, "\n");
  // Keep emoji selectors and joiners in context, e.g. the black cat. Never strip them from the count.
  const scan = s
    .replace(/(?<=\p{Emoji})[\uFE0E\uFE0F]/gu, "")
    .replace(
      /(?<=\p{Extended_Pictographic}\p{Emoji_Modifier}?)\u200D(?=\p{Extended_Pictographic})/gu,
      "",
    )
    .replaceAll("\n", "");
  const hidden = scan.match(
    /[\p{Cc}\p{Cs}\p{Cf}\p{Default_Ignorable_Code_Point}\u00A0\u2028\u2029\uFFFE\uFFFF]/u,
  );
  if (hidden) {
    const code = hidden[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    throw new Error(field + " contains an invisible or invalid character U+" + code);
  }
  if (s.trim() !== s || (!multiline && s.includes("\n"))) {
    throw new Error(field + " has outer whitespace or an unexpected line break");
  }
  if (
    /file:\/\/|(?:^|[\s("'=])(?:\/(?:Users|home|tmp|private|var\/folders|mnt\/data)\/|[a-z]:\\)/iu.test(
      s,
    )
  ) {
    throw new Error(field + " contains a local path");
  }
  return s;
}

export function distinct(values, field) {
  const keys = values.map((v) => v.normalize("NFKC").toLowerCase().replace(/\s+/gu, " "));
  if (new Set(keys).size !== keys.length) throw new Error("duplicate " + field);
}

export function block(s) {
  const longest = Array.from(s.matchAll(/\x60+/gu), (m) => m[0].length).reduce(
    (a, b) => Math.max(a, b),
    2,
  );
  const fence = "\x60".repeat(longest + 1);
  return [fence + "text", s, fence].join("\n");
}

export function draft() {
  const pending = new Set();
  const notes = [],
    summary = [];

  // Derive both the printed counts and the checklist from the actual pasteable strings.
  function measure(field, s, limit) {
    const codePoints = Array.from(s).length;
    const utf16 = s.length;
    const count = Math.max(codePoints, utf16);
    const units = codePoints + " code points, " + utf16 + " UTF-16 units";
    const line = field + " " + count + " / " + (limit ?? "?") + " (" + units + ")";
    if (limit !== null && count > limit) throw new Error(line + " exceeds the maximum");
    if (limit === null) notes.push(field + " has no verified maximum. Length not checked");
    summary.push(line);
    for (const [item] of s.matchAll(
      /\[[^[\]\n]+\]|【[^【】\n]+】|\{\{[^{}\n]+\}\}|<[^<>\n]+>|\b(?:TBD|TODO|TBC)\b/gu,
    )) {
      if (!pending.has(item)) notes.push("fill before publishing " + item);
      pending.add(item);
    }
    return { count, limit, codePoints, utf16 };
  }

  function finish(document, sections, before) {
    const heading = text(before, "before");
    const missing = [...pending];
    const checklist = missing.length
      ? ["## " + heading + "\n\n" + missing.map((x) => "- " + x).join("\n")]
      : [];
    const markdown = [...checklist, ...sections].join("\n\n") + "\n";
    return { document: { before: heading, missing, ...document }, markdown, summary, notes };
  }
  return { measure, finish, notes };
}

function testDraft() {
  const { measure, finish } = draft();
  assert.deepEqual(measure("A", text("🐈‍⬛\r\n猫", "A", true), 6), {
    count: 6,
    codePoints: 5,
    utf16: 6,
    limit: 6,
  });
  assert.throws(() => measure("B", "😺", 1), /1 code points, 2 UTF-16/u);
  for (const c of [
    "\u200B",
    "\u200C",
    "\u200D",
    "\uFEFF",
    "\u00AD",
    "\u2060",
    "\u202E",
    "\uFE0F",
    "\0",
  ]) {
    assert.throws(() => text("a" + c + "b", "field"), /invisible/u);
  }
  assert.equal(text("👨🏾‍🎤☀️", "emoji"), "👨🏾‍🎤☀️");
  assert.throws(() => text("file:///tmp/test", "path"), /path/u);
  assert.throws(() => distinct(["É", "e\u0301"], "x"), /duplicate/u);
  measure("C", "[数量] [数量] {{name}}", null);
  const out = finish({}, ["body"], "待补");
  assert.deepEqual(out.document.missing, ["[数量]", "{{name}}"]);
  assert.ok(out.markdown.startsWith("## 待补\n\n- [数量]\n- {{name}}"));
  assert.equal(out.notes.length, 3);
}

function processPair(file, write, compile, silent = false) {
  const { dir, name, ext } = parse(file);
  if (!name || ext !== ".json") throw new Error("expected a .json file");
  const md = join(dir, name + ".md");
  const input = JSON.parse(readFileSync(file, "utf8"));
  const { document, markdown, notes, summary } = compile(input);
  if (write) {
    writeFileSync(md, markdown);
    writeFileSync(file, JSON.stringify(document, null, 2) + "\n");
  } else {
    if (!isDeepStrictEqual(input, document))
      throw new Error(name + ".json is stale or incomplete. Run --write");
    if (readFileSync(md, "utf8") !== markdown) throw new Error(name + ".md differs. Run --write");
  }
  if (!silent) {
    for (const line of summary) console.log("OK " + line);
    for (const note of notes) console.log("NOTE " + note);
    console.log("OK " + (write ? "wrote " : "verified ") + name + ".json and " + name + ".md");
  }
}

function testPair(name, compile, sample) {
  const dir = mkdtempSync(join(tmpdir(), "draft-" + name + "-"));
  try {
    const file = join(dir, name + ".json");
    writeFileSync(file, JSON.stringify(sample));
    processPair(file, true, compile, true);
    processPair(file, false, compile, true);
    writeFileSync(join(dir, name + ".md"), "edited");
    assert.throws(() => processPair(file, false, compile, true), /md differs/u);
    writeFileSync(file, JSON.stringify({ ...sample, missing: ["stale"] }));
    assert.throws(() => processPair(file, false, compile, true), /stale/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function cli(name, compile, selfTest) {
  const args = process.argv.slice(2);
  try {
    if (args.length === 1 && args[0] === "--self-test") {
      testDraft();
      testPair(name, compile, selfTest(assert));
      console.log("OK " + name + " self-test");
      return;
    }
    const usage = "Pass [--write] " + name + ".json or --self-test. See SKILL.md.";
    if (args.length === 1 && args[0] === "--help") return console.log(usage);
    const write = args[0] === "--write";
    if (args.length !== (write ? 2 : 1)) throw new Error(usage);
    processPair(args.at(-1), write, compile);
  } catch (error) {
    console.error("FIX " + error.message.replace(/[\r\n]+/gu, " "));
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url) && process.argv[2] === "--self-test") {
  testDraft();
  console.log("OK draft self-test");
}
