import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse } from "node:path";
import { isDeepStrictEqual } from "node:util";

export function text(value, field, multiline = false) {
  if (typeof value !== "string" || !/[^\s\p{Cf}]/u.test(value)) throw new Error(field + " needs text");
  const s = value.replace(/\r\n?/gu, "\n");
  if (s !== s.trim() || (!multiline && s.includes("\n"))) {
    throw new Error(field + " has outer whitespace or an unexpected line break");
  }
  if (/[\p{Cc}\p{Cs}\u2028\u2029\uFEFF\uFFFE\uFFFF]/u.test(s.replaceAll("\n", "")) ||
      /file:\/\/|\/(?:Users|home|private|tmp|var\/folders|mnt\/data)\/|[A-Za-z]:\\/iu.test(s)) {
    throw new Error(field + " contains invalid text or a local path");
  }
  return s;
}

export function distinct(values, field) {
  const keys = values.map(v => v.normalize("NFKC").toLowerCase().replace(/\s+/gu, " "));
  if (new Set(keys).size !== keys.length) throw new Error("duplicate " + field);
}

export function block(s) {
  const fence = "`".repeat(Math.max(3, ...Array.from(s.matchAll(/`+/gu), m => m[0].length + 1)));
  return [fence + "text", s, fence].join("\n");
}

export function bound(value, field) {
  if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) {
    throw new Error(field + " must be a positive integer");
  }
  return value;
}

// Rebuild every derived field from the editable fields, even in read-only mode.
export function cli(name, compile, selfTest) {
  function processPair(file, write, quiet = false) {
    const { dir, name: stem, ext } = parse(file);
    if (ext !== ".json") throw new Error("expected a .json file");
    const md = join(dir, stem + ".md");
    const input = JSON.parse(readFileSync(file, "utf8"));
    const { document, markdown, notes, summary } = compile(input);
    if (write) {
      writeFileSync(file, JSON.stringify(document, null, 2) + "\n");
      writeFileSync(md, markdown);
    } else {
      if (!isDeepStrictEqual(input, document)) throw new Error(stem + ".json has stale or missing data. Run --write");
      if (readFileSync(md, "utf8") !== markdown) throw new Error(stem + ".md differs. Run --write");
    }
    if (!quiet) {
      for (const line of summary) console.log("OK " + line);
      for (const note of notes) console.log("NOTE " + note);
      console.log("OK " + (write ? "wrote " : "verified ") + stem + ".json and " + stem + ".md");
    }
  }

  const args = process.argv.slice(2);
  try {
    if (args.length === 1 && args[0] === "--self-test") {
      const sample = selfTest(assert);
      const dir = mkdtempSync(join(tmpdir(), name + "-"));
      try {
        const file = join(dir, name + ".json");
        writeFileSync(file, JSON.stringify(sample));
        processPair(file, true, true);
        processPair(file, false, true);
        writeFileSync(join(dir, name + ".md"), "edited");
        assert.throws(() => processPair(file, false, true), /md differs/u);
        writeFileSync(file, JSON.stringify({ ...sample, counts: [] }));
        assert.throws(() => processPair(file, false, true), /stale/u);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
      console.log("OK " + name + " self-test");
    } else {
      const write = args[0] === "--write";
      const usage = "Pass [--write] " + name + ".json or --self-test. See SKILL.md.";
      if (args.length === 1 && args[0] === "--help") return console.log(usage);
      if (args.length !== (write ? 2 : 1)) throw new Error(usage);
      processPair(args.at(-1), write);
    }
  } catch (error) {
    console.error("FIX " + error.message.replace(/[\r\n]+/gu, " "));
    process.exitCode = 1;
  }
}
