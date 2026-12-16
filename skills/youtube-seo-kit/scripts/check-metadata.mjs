#!/usr/bin/env node
// Checks a YouTube metadata pack (JSON) against YouTube's published limits.
// Zero dependencies, Node >= 18. Run with --help for usage.

import { readFile } from "node:fs/promises";

const HELP = `Usage: node check-metadata.mjs <metadata.json> [--json]

Checks a YouTube metadata pack against YouTube's published limits
(see references/youtube-limits.md) and prints a report.

metadata.json fields:
  title             string   required  the title you will publish
  alternateTitles   string[] optional  other titles (checked the same way)
  description       string   required  full description, chapters included
  tags              string[] optional  one tag per item, no commas
  pinnedComment     string   optional
  primaryKeyword    string   optional  1-2 words the video is about
  videoLength       string|number optional  "12:34", "1:02:03" or seconds;
                                      enables the last-chapter check

Options:
  --json    print the report as JSON instead of text
  --help    show this help

Exit code: 0 when there are no errors (warnings allowed), 1 otherwise.`;

const LIMITS = {
  titleChars: 100,
  descriptionChars: 5000,
  descriptionApiBytes: 5000,
  tagsChars: 500,
  hashtagsIgnoredAbove: 60,
  minChapters: 3,
  minChapterSeconds: 10,
};
const GUIDANCE = {
  titleVisibleChars: 60,
  openingChars: 200,
  maxCapsWords: 2,
  maxEmoji: 2,
  maxHashtags: 5,
};

const INVALID = /[<>]/;
const EMOJI = /\p{Extended_Pictographic}/gu;
const HASHTAG = /(^|[^\p{L}\p{N}_&])#([\p{L}\p{N}_]+)/gu;
const CHAPTER_LINE = /^\s*(?:[-*•]\s*)?\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?(?=\s|$)\s*[-–—:|]?\s*(.*)$/;

const chars = (text) => [...text].length;

export function parseTime(value) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value !== "string" || !/^\d{1,2}(:\d{1,2}){1,2}$/.test(value.trim())) return null;
  return value
    .trim()
    .split(":")
    .map(Number)
    .reduce((total, part) => total * 60 + part, 0);
}

export function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Length of the tag list as the YouTube Data API counts it. */
export function tagsLength(tags) {
  const items = tags.map((tag) => chars(tag) + (/\s/.test(tag) ? 2 : 0));
  return items.reduce((sum, n) => sum + n, 0) + Math.max(0, tags.length - 1);
}

export function extractHashtags(text) {
  return [...text.matchAll(HASHTAG)].map((match) => `#${match[2]}`);
}

export function extractChapters(description) {
  return description
    .split("\n")
    .map((line) => CHAPTER_LINE.exec(line))
    .filter(Boolean)
    .map((match) => ({ time: match[1], seconds: parseTime(match[1]), label: match[2].trim() }));
}

function checkTitle(title, keyword, field) {
  const found = [];
  const add = (level, message) => found.push({ level, field, message });
  if (typeof title !== "string" || title.trim() === "") {
    add("error", "is missing or empty");
    return found;
  }
  const length = chars(title);
  if (length > LIMITS.titleChars) {
    add("error", `${length} characters; YouTube allows ${LIMITS.titleChars}`);
  } else if (length > GUIDANCE.titleVisibleChars) {
    add(
      "warn",
      `${length} characters; viewers may only see the start, so keep the hook in the first ~${GUIDANCE.titleVisibleChars}`,
    );
  }
  if (INVALID.test(title)) add("error", "contains < or >, which YouTube rejects");
  const capsWords = title.split(/\s+/).filter((w) => /\p{Lu}{2,}/u.test(w) && w === w.toUpperCase());
  if (capsWords.length > GUIDANCE.maxCapsWords) {
    add("warn", `${capsWords.length} ALL-CAPS words; YouTube advises limiting ALL CAPS`);
  }
  const emoji = title.match(EMOJI) ?? [];
  if (emoji.length > GUIDANCE.maxEmoji) {
    add("warn", `${emoji.length} emoji; YouTube advises limiting emoji`);
  }
  if (keyword && !title.toLowerCase().includes(keyword.toLowerCase())) {
    add("warn", `does not contain the primary keyword "${keyword}"`);
  }
  if (found.length === 0) add("ok", `${length}/${LIMITS.titleChars} characters`);
  return found;
}

function checkChapters(description, videoLength) {
  const found = [];
  const add = (level, message) => found.push({ level, field: "chapters", message });
  const chapters = extractChapters(description);
  if (chapters.length === 0) {
    const long = videoLength !== null && videoLength >= 180;
    add(long ? "warn" : "info", "no chapter timestamps found in the description");
    return found;
  }
  if (chapters[0].seconds !== 0) {
    add("error", `the first timestamp is ${chapters[0].time}; it must be 00:00`);
  }
  if (chapters.length < LIMITS.minChapters) {
    add("error", `${chapters.length} timestamps; YouTube needs at least ${LIMITS.minChapters}`);
  }
  chapters.forEach((chapter, index) => {
    if (chapter.label === "") add("warn", `${chapter.time} has no chapter title`);
    if (videoLength !== null && chapter.seconds >= videoLength) {
      add("error", `${chapter.time} is at or after the end of the video (${formatTime(videoLength)})`);
    }
    const next = chapters[index + 1];
    const end = next ? next.seconds : videoLength;
    if (end === null || end === undefined) return;
    if (next && next.seconds <= chapter.seconds) {
      add("error", `${next.time} is not after ${chapter.time}; timestamps must ascend`);
    } else if (end - chapter.seconds < LIMITS.minChapterSeconds) {
      add(
        "error",
        `"${chapter.label}" (${chapter.time}) lasts ${end - chapter.seconds}s; chapters need at least ${LIMITS.minChapterSeconds}s`,
      );
    }
  });
  if (videoLength === null) {
    add("info", "no videoLength given, so the last chapter's length was not checked");
  }
  if (!found.some((item) => item.level === "error")) {
    add("ok", `${chapters.length} chapters: ${chapters.map((c) => c.time).join(", ")}`);
  }
  return found;
}

function checkDescription(description, keyword, videoLength) {
  const found = [];
  const add = (level, message) => found.push({ level, field: "description", message });
  if (typeof description !== "string" || description.trim() === "") {
    add("error", "is missing or empty");
    return found;
  }
  const length = chars(description);
  const bytes = Buffer.byteLength(description, "utf8");
  if (length > LIMITS.descriptionChars) {
    add("error", `${length} characters; YouTube allows ${LIMITS.descriptionChars}`);
  } else {
    add("ok", `${length}/${LIMITS.descriptionChars} characters`);
  }
  if (bytes > LIMITS.descriptionApiBytes && length <= LIMITS.descriptionChars) {
    add(
      "warn",
      `${bytes} UTF-8 bytes; Studio counts characters, but the Data API caps descriptions at ${LIMITS.descriptionApiBytes} bytes`,
    );
  }
  if (INVALID.test(description)) add("error", "contains < or >, which YouTube rejects");
  const opening = [...description].slice(0, GUIDANCE.openingChars).join("");
  if (keyword && !opening.toLowerCase().includes(keyword.toLowerCase())) {
    add(
      "warn",
      `the primary keyword "${keyword}" is not in the first ${GUIDANCE.openingChars} characters (the lines viewers see first)`,
    );
  }
  const tagDump = description
    .split("\n")
    .find((line) => /^\s*tags?\s*:/i.test(line) || line.split(",").length >= 10);
  if (tagDump) {
    add(
      "warn",
      "a line looks like a keyword/tag list; excessive tags in a description break YouTube's spam policy",
    );
  }
  return [...found, ...checkChapters(description, videoLength)];
}

function checkHashtags(title, description) {
  const found = [];
  const add = (level, message) => found.push({ level, field: "hashtags", message });
  const all = [...extractHashtags(title ?? ""), ...extractHashtags(description ?? "")];
  const unique = [...new Set(all.map((tag) => tag.toLowerCase()))];
  if (unique.length > LIMITS.hashtagsIgnoredAbove) {
    add("error", `${unique.length} hashtags; above ${LIMITS.hashtagsIgnoredAbove} YouTube ignores all of them`);
  } else if (unique.length > GUIDANCE.maxHashtags) {
    add("warn", `${unique.length} hashtags; a few focused ones beat many (YouTube shows up to 3 by the title)`);
  } else if (unique.length === 0) {
    add("info", "no hashtags; 2-3 relevant ones at the end of the description are enough");
  } else {
    add("ok", `${unique.length}: ${all.filter((t, i) => all.indexOf(t) === i).join(" ")}`);
  }
  return found;
}

function checkTags(tags) {
  const found = [];
  const add = (level, message) => found.push({ level, field: "tags", message });
  if (tags === undefined) return found;
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== "string")) {
    add("error", "must be an array of strings");
    return found;
  }
  const clean = tags.map((tag) => tag.trim()).filter(Boolean);
  const length = tagsLength(clean);
  if (length > LIMITS.tagsChars) {
    add("error", `${length} characters as YouTube counts them; the limit is ${LIMITS.tagsChars}`);
  } else {
    add("ok", `${clean.length} tags, ${length}/${LIMITS.tagsChars} characters as YouTube counts them`);
  }
  clean
    .filter((tag) => tag.includes(",") || INVALID.test(tag))
    .forEach((tag) => add("error", `"${tag}" contains a comma, < or >`));
  clean
    .filter((tag) => tag.startsWith("#"))
    .forEach((tag) => add("warn", `"${tag}" starts with #; tags are not hashtags`));
  const seen = new Set();
  clean.forEach((tag) => {
    const key = tag.toLowerCase();
    if (seen.has(key)) add("warn", `"${tag}" is duplicated`);
    seen.add(key);
  });
  return found;
}

export function checkMetadata(meta) {
  const keyword = typeof meta.primaryKeyword === "string" ? meta.primaryKeyword.trim() : "";
  const videoLength = meta.videoLength === undefined ? null : parseTime(meta.videoLength);
  const findings = [];
  if (meta.videoLength !== undefined && videoLength === null) {
    findings.push({ level: "error", field: "videoLength", message: 'use "mm:ss", "h:mm:ss" or seconds' });
  }
  findings.push(...checkTitle(meta.title, keyword, "title"));
  (meta.alternateTitles ?? []).forEach((title, i) =>
    findings.push(...checkTitle(title, keyword, `alternateTitles[${i}]`)),
  );
  findings.push(...checkDescription(meta.description, keyword, videoLength));
  findings.push(...checkHashtags(meta.title, meta.description));
  findings.push(...checkTags(meta.tags));
  if (typeof meta.pinnedComment === "string") {
    findings.push({ level: "info", field: "pinnedComment", message: `${chars(meta.pinnedComment)} characters` });
  }
  const tagsField = Array.isArray(meta.tags) ? meta.tags.map((t) => String(t).trim()).filter(Boolean).join(", ") : "";
  return {
    errors: findings.filter((f) => f.level === "error").length,
    warnings: findings.filter((f) => f.level === "warn").length,
    findings,
    tagsField,
  };
}

function printReport(report) {
  const label = { error: "ERROR", warn: "WARN ", info: "INFO ", ok: "OK   " };
  report.findings.forEach((f) => console.log(`${label[f.level]} ${f.field}: ${f.message}`));
  if (report.tagsField) {
    console.log(`\nTags field (paste into YouTube Studio):\n${report.tagsField}`);
  }
  console.log(`\n${report.errors} error(s), ${report.warnings} warning(s).`);
}

async function main(argv) {
  if (argv.includes("--help") || argv.includes("-h") || argv.length === 0) {
    console.log(HELP);
    return argv.length === 0 ? 1 : 0;
  }
  const file = argv.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("Give the path of a metadata JSON file. See --help.");
    return 1;
  }
  let meta;
  try {
    meta = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    console.error(
      error.code === "ENOENT"
        ? `File not found: ${file}`
        : `Could not read ${file} as JSON: ${error.message}`,
    );
    return 1;
  }
  if (typeof meta !== "object" || meta === null || Array.isArray(meta)) {
    console.error(`${file} must hold a JSON object with title, description and tags. See --help.`);
    return 1;
  }
  const report = checkMetadata(meta);
  if (argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else printReport(report);
  return report.errors > 0 ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("check-metadata.mjs")) {
  process.exitCode = await main(process.argv.slice(2));
}
