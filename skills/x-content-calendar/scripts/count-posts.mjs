#!/usr/bin/env node
// Node 18+. No network or account access.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parse, join } from "node:path";
import { measurePost, STANDARD_LIMIT } from "./lib/x-text.mjs";

const HELP = `Usage:
  node scripts/count-posts.mjs --write posts.json   Generate posts.md and enrich posts.json
  node scripts/count-posts.mjs posts.json           Recount and check both files without writing
  node scripts/count-posts.mjs --self-test

Draft: {"mode":"thread","posts":[{"index":1,"text":"..."},{"index":2,"text":"..."}]}
Use "single" for three alternatives. Include "linkReason" when there is a link.
The default limit is 280. Set "limit":25000 only for requested subscription long posts.
FIX blocks delivery. NOTE calls for editorial review.`;

const LOCAL_PATH = /(?:file:\/\/|(?:^|\s|[("'`])(?:\/(?:Users|home|private|tmp|var\/folders|mnt\/data)\/|[A-Za-z]:\\))/iu;
const INVALID_TEXT = /[\uFEFF\uFFFE\uFFFF\p{Surrogate}]/u;
const PREFIX = /^(\d+)\/(\d*)\s+/u;
const SUFFIX = /\s+(\d+)\/(\d+)$/u;

// Look for an actual sequence. A lone fraction or date in a reply isn't a counter.
function numbering(posts) {
  for (const pattern of [PREFIX, SUFFIX]) {
    const labels = posts.map(post => pattern.exec(post?.text));
    if (labels[0]?.[1] === "1" || labels.filter(Boolean).length > 1) return pattern;
  }
}

function checkOpener(prose, errors, notes) {
  // Remove labels, handles and hashtags before testing for a substantive opening.
  const body = prose.replace(PREFIX, "").replace(SUFFIX, "")
    .replace(/(?:^|\s)[@#]\S+/gu, " ").trim();
  const words = body.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/gu, " ").trim();
  if (!/\p{L}/u.test(words) ||
      /^(?:(?:heres )?(?:a )?(?:short )?thread(?: below)?|read on|keep reading|more below|串帖|看下文|请看下文|接上文|继续看)$/iu.test(words)) {
    errors.push("give the opener a subject and a takeaway that stand on their own");
  } else if (/[?？]$/u.test(body) || /(?:\.\.\.|…|:|：)$/u.test(body)) {
    notes.push("read the opener alone and check that it delivers an answer or a concrete fact");
  }
}

function review(input, verifyStored = false) {
  if (!Array.isArray(input?.posts)) throw new Error("expected an object with a posts array");
  const { mode, posts, limit = STANDARD_LIMIT, linkReason } = input;
  const thread = mode === "thread";
  const errors = [];
  const notes = [];
  if (!thread && mode !== "single") errors.push('mode must be "single" or "thread"');
  if (thread && posts.length < 2) errors.push("a thread needs at least two posts");
  if (!thread && posts.length !== 3) errors.push("single mode needs three alternatives");
  if (limit !== STANDARD_LIMIT && limit !== 25000) errors.push("use limit 280 or 25000");
  if (limit === 25000) notes.push("long post estimate using standard weights, confirm in the composer");
  if (verifyStored && input.limit === undefined) errors.push("missing limit, regenerate with --write");
  if (linkReason !== undefined && (typeof linkReason !== "string" || !linkReason.trim() ||
      /[\r\n]/u.test(linkReason) || LOCAL_PATH.test(linkReason) || INVALID_TEXT.test(linkReason))) {
    errors.push("write linkReason as a single plain sentence without local paths");
  }

  const pattern = thread && numbering(posts);
  const seen = new Set();
  const rows = posts.map((post, offset) => {
    const index = offset + 1;
    const problems = [];
    const advice = [];
    const text = typeof post?.text === "string" ? post.text.replace(/\r\n?/gu, "\n") : "";
    const { count, links, prose } = measurePost(text);
    const hasLink = links.length > 0;
    if (post?.index !== index) problems.push(`expected index ${index} in array order`);
    if (!/[^\s\p{Cf}]/u.test(text)) problems.push("empty post");
    if (INVALID_TEXT.test(text)) problems.push("remove invalid Unicode");
    if (LOCAL_PATH.test(text)) problems.push("remove local file paths");
    if (count > limit) problems.push(`over by ${count - limit}`);
    if (verifyStored) {
      if (post?.count !== count) problems.push("stored count is missing or stale");
      if (post?.hasLink !== hasLink) problems.push("stored hasLink is missing or stale");
      if (post?.text !== text) problems.push("use LF line breaks");
    }
    if (/https?:\/\//iu.test(prose)) advice.push("an unrecognized URL was counted as ordinary text");
    if (links.length > 1) advice.push("check that each link serves a distinct purpose");
    if (thread && hasLink && index !== posts.length) {
      advice.push("check that the link is needed here and the placement is explained");
    }

    if (pattern) {
      const label = pattern.exec(text);
      if (!label || Number(label[1]) !== index || (label[2] && Number(label[2]) !== posts.length)) {
        problems.push("visible numbering is missing or disagrees with the thread order or total");
      }
    }
    if (thread && index === 1) checkOpener(prose, problems, advice);
    const key = (pattern ? text.replace(pattern, "") : text).trim().normalize("NFC");
    if (seen.has(key)) problems.push("duplicate copy");
    seen.add(key);
    return { post: { index, text, count, hasLink }, problems, advice };
  });

  if (rows.some(row => row.post.hasLink) && linkReason === undefined) {
    errors.push("add linkReason to explain the placement outside the copy");
  }
  const document = { mode, limit, posts: rows.map(row => row.post), linkReason };
  const valid = !errors.length && rows.every(row => !row.problems.length);
  return { document, rows, errors, notes, valid };
}

function render({ mode, limit, posts, linkReason }) {
  const blocks = posts.map(({ index, text, count }) => {
    const label = mode === "thread" ? `${index}/${posts.length}` : "ABC"[index - 1];
    const fence = "`".repeat(Math.max(3, ...Array.from(text.matchAll(/`+/gu), m => m[0].length + 1)));
    return `## ${label}\n\n${fence}text\n${text}\n${fence}\n${count} / ${limit}`;
  });
  if (linkReason) blocks.push(`> ${linkReason}`);
  return blocks.join("\n\n") + "\n";
}

function report({ document, rows, errors, notes }) {
  for (const { post, problems, advice } of rows) {
    const summary = `${post.index}  ${post.count} / ${document.limit}  link=${post.hasLink}`;
    console.log(problems.length ? `FIX ${summary}  ${problems.join(". ")}` : `OK ${summary}`);
    for (const note of advice) console.log(`NOTE ${post.index}  ${note}`);
  }
  for (const message of errors) console.log(`FIX ${message}`);
  for (const message of notes) console.log(`NOTE ${message}`);
}

function processFile(file, write) {
  const { dir, name, ext } = parse(file);
  if (ext !== ".json") throw new Error("supply a .json file");
  const markdown = join(dir, name + ".md");
  const input = JSON.parse(readFileSync(file, "utf8"));
  const result = review(input, !write);
  report(result);
  if (!result.valid) return 1;
  const output = render(result.document);
  if (write) {
    writeFileSync(markdown, output);
    writeFileSync(file, JSON.stringify(result.document, null, 2) + "\n");
    console.log(`OK wrote ${name}.md and ${name}.json`);
  } else {
    if (!existsSync(markdown)) throw new Error(`missing ${name}.md, regenerate with --write`);
    if (readFileSync(markdown, "utf8") !== output) {
      throw new Error(`${name}.md differs from the recounted JSON, regenerate with --write`);
    }
    console.log("OK both files agree");
  }
  return 0;
}

function selfTest() {
  const examples = [
    ["Hello, world!", 13],
    ["cafe\u0301", 4],
    ["a\n\nb", 4],
    ["#tag @name", 10],
    ["See https://example.com", 27, 1],
    ["http://x.co https://example.com/a/very/long/path?from=post&lang=en", 47, 2],
    ["(https://example.org/wiki/Word_(book)).", 26, 1],
    ["读 example.com/guide。", 28, 1],
    ["a@example.com", 13],
    ["😺", 2],
    ["🙋🏽", 2],
    ["👩🏿‍💻", 2],
    ["👨‍👩‍👧‍👦", 2],
    ["🏳️‍🌈🇯🇵1️⃣1\u20e3", 8],
    ["© ©️", 4],
    ["中文かな한글", 12],
    ["A\n猫👨🏾‍🎤 https://example.com/x!", 31, 1],
    ["\u10ff\u1100\u2000\u200d\u200e\u2010\u201f\u2020\u2032\u2037\u2038", 15],
    ["a".repeat(280), 280],
    ["a".repeat(281), 281],
    ["猫".repeat(140), 280],
    ["👩🏿‍💻".repeat(140) + "!", 281],
  ];
  for (const [text, expected, links = 0] of examples) {
    const result = measurePost(text);
    assert.equal(result.count, expected, JSON.stringify(text));
    assert.equal(result.links.length, links, JSON.stringify(text));
  }

  const pair = (a, b) => ({
    mode: "thread",
    posts: [{ index: 1, text: a }, { index: 2, text: b }],
  });
  const fits = (draft, verify) => review(draft, verify).valid;
  const atLimit = pair("x".repeat(280), "Second post");
  assert.ok(fits(atLimit));
  assert.ok(!fits(pair("x".repeat(281), "Second post")));
  assert.ok(!fits(pair("  ", "Second post")));
  assert.ok(!fits(pair("A thread 🧵", "Second post")));
  assert.ok(!fits({ ...pair("https://example.org", "Second post"), linkReason: "Source." }));
  assert.ok(!fits(pair("1/2 First", "3/2 Second")));
  assert.ok(!fits(pair("1/2 First", "Second")));
  assert.ok(fits(pair("First", "1/3 cup of oats")));
  assert.ok(fits(pair("1/2 First", "2/2 Second")));
  assert.ok(!fits(pair("First", "First")));
  assert.ok(!fits(pair("First", "https://example.com/download")));
  assert.ok(!fits({ ...atLimit, limit: 281 }));
  const single = { mode: "single", posts: [...atLimit.posts, { index: 3, text: "Third" }] };
  assert.ok(fits(single));
  assert.ok(!fits({ ...single, posts: atLimit.posts }));
  const broken = pair("First", "Second");
  broken.posts[1].index = 3;
  assert.ok(!fits(broken));
  const { document } = review(pair("First\r\nline", "Second"));
  assert.ok(fits(document, true));
  assert.equal(document.posts[0].count, 10);
  document.posts[1].hasLink = true;
  assert.ok(!fits(document, true));
  document.posts[1].hasLink = false;
  assert.ok(render(document).includes("First\nline\n```\n10 / 280"));
  document.posts[0].count++;
  assert.ok(!fits(document, true));
  console.log(`OK ${examples.length} counting cases, boundaries, thread checks and file rendering`);
}

function main(args) {
  if (args.length === 1 && args[0] === "--self-test") return selfTest();
  if (args.length === 1 && args[0] === "--help") return console.log(HELP);
  const write = args[0] === "--write";
  if (args.length !== (write ? 2 : 1)) throw new Error("see --help for usage");
  process.exitCode = processFile(args.at(-1), write);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`FIX ${error.message.replace(/[\r\n]+/gu, " ")}`);
  process.exitCode = 1;
}
