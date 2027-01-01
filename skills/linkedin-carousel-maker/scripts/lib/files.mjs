import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const LOCAL = /file:\/\/|\/(?:Users|home|private|tmp|var\/folders|mnt\/data)\/|[a-z]:\\/iu;

export function copy(value, field, multiline = false) {
  if (typeof value !== "string" || !/[^\s\p{Cf}]/u.test(value))
    throw new Error(`${field} needs text`);
  const text = value.replace(/\r\n?/gu, "\n");
  if (text !== text.trim()) throw new Error(field + " has outer whitespace");
  if (!multiline && text.includes("\n")) throw new Error(`${field} needs one line`);
  if (
    /[\p{Cc}\p{Cs}\u2028\u2029\uFEFF\uFFFE\uFFFF]/u.test(text.replaceAll("\n", "")) ||
    LOCAL.test(text)
  ) {
    throw new Error(`${field} contains control characters, invalid Unicode or local paths`);
  }
  return text;
}

export function block(text) {
  const fence = "`".repeat(
    Math.max(3, ...Array.from(text.matchAll(/`+/gu), (m) => m[0].length + 1)),
  );
  return `${fence}text\n${text}\n${fence}`;
}

export function output(dir, name, contents, write) {
  const file = join(dir, name);
  if (write) writeFileSync(file, contents);
  else if (!readFileSync(file).equals(Buffer.from(contents))) {
    throw new Error(`${name} differs from the checked input. Regenerate and check again`);
  }
}

// Each executable exercises real files in a disposable directory.
export function cli(source, run, test) {
  const args = process.argv.slice(2);
  const folder = source.slice(0, -5);
  const usage = "Pass " + folder + "/" + source + " or --self-test. See SKILL.md.";
  try {
    if (args.length === 1 && args[0] === "--help") {
      console.log(usage);
    } else if (args.length === 1 && args[0] === "--self-test") {
      const dir = mkdtempSync(join(tmpdir(), "skill-check-"));
      try {
        test(dir, assert);
        console.log("OK self-test");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    } else {
      if (
        args.length !== 1 ||
        basename(args[0]) !== source ||
        basename(dirname(resolve(args[0]))) !== folder
      )
        throw new Error(usage);
      run(JSON.parse(readFileSync(args[0], "utf8")), dirname(args[0]));
    }
  } catch (error) {
    console.error(`FIX ${error.message.replace(/[\r\n]+/gu, " ")}`);
    process.exitCode = 1;
  }
}
