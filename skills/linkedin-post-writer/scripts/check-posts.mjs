#!/usr/bin/env node
import { block, cli, distinct, draft, text } from "./lib/draft.mjs";
import { plain } from "./format-text.mjs";

const LIMIT = 3000;
const URL = /https?:\/\/[^\s]+/giu;
const MARKUP = [
  /^(?: {4}|\s*(?:#{1,6}(?:\s|$)|>|~{3,}|[-=*_]{3,}\s*$|[-+*]\s+\[[ xX]\]))/mu,
  /^\s*(?:[•◦‣▪▫●○◆■▶▸✓✔➜]|[0-9]\uFE0F?\u20E3|\d{1,3}[、）]|\d{1,3}[.)](?=\p{Script=Han}))/mu,
  /^\s*(?:[*+‒–—→·]|\d{1,3}[.)]|[a-z][.)]|\(\d+\))\s+/imu,
  /(?:\x60|\*\*|__|~~|\*[^*\n]+\*|(?<![\p{L}\p{N}])_[^_\n]+_(?![\p{L}\p{N}]))/u,
  /(?:\[[^\]\n]*\]\(|^\s*\[[^\]\n]+\]:\s*URL\b|<\/?(?:b|i|strong|em|li|ul|ol|br|p|h[1-6])\b[^>]*>)/imu,
  /^\s*\|?.*?\|\s*:?-{3,}:?\s*\|/mu,
];

function proseOf(value, field) {
  // Keep URL fragments and query strings out of the markup and hashtag parsers only.
  const s = value.replace(URL, "URL");
  if (MARKUP.some((pattern) => pattern.test(s))) {
    throw new Error(field + " remove Markdown, HTML or list markers other than '- '");
  }
  const lines = s.split("\n");
  if (lines.at(-1).startsWith("#")) {
    const tags = lines.pop().split(/ +/u);
    for (const tag of tags) {
      if (!/^#[\p{L}\p{N}][\p{L}\p{M}\p{N}]*$/u.test(tag) || /\u20E3/u.test(tag)) {
        throw new Error(
          field + " each tag needs # and letters or numbers, without spaces or punctuation",
        );
      }
    }
    distinct(tags, field + " hashtag");
  }
  const prose = lines.join("\n").trim();
  if (/＃|(?<![Cc])#|[Cc]#(?=\S)/u.test(prose)) {
    throw new Error(field + " put hashtags alone on the final line, separated by spaces");
  }
  if (!/[\p{L}\p{N}]/u.test(value.replace(URL, "").replace(/^#.*$/gmu, "")))
    throw new Error(field + " needs a post body");
  return prose;
}

// Multiset Dice similarity over adjacent character pairs works for unspaced text too.
// Ignore capitalization, decoration, destinations and tags, not just exact matches.
function fingerprint(value) {
  const key = value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]/gu, "");
  const chars = Array.from(key);
  const pairs = new Map();
  for (let i = 1; i < chars.length; i++) {
    const pair = chars[i - 1] + chars[i];
    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
  }
  return { key, pairs, size: chars.length - 1 };
}

function overlap(a, b) {
  if (a.key === b.key) return 1;
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const [pair, n] of a.pairs) shared += Math.min(n, b.pairs.get(pair) ?? 0);
  return (2 * shared) / (a.size + b.size);
}

function copy(row) {
  return block(row.text) + "\n" + row.count + " / " + row.limit;
}

function compile(input) {
  if (!Array.isArray(input?.posts) || input.posts.length !== 3)
    throw new Error("supply three posts");
  const { measure, finish, notes } = draft();
  const sections = [],
    previous = [];
  const posts = input.posts.map((post, index) => {
    const field = "ABC"[index];
    const angle = text(post?.angle, field + " angle");
    const value = text(post?.text, field + " text", true);
    const row = { angle, text: value, ...measure(field, value, LIMIT) };
    const prose = proseOf(value, field);
    const key = fingerprint(prose);
    previous.forEach((other, i) => {
      const score = overlap(other, key);
      const label = "ABC"[i] + " and " + field;
      if (score >= 0.85)
        throw new Error(label + " are duplicates or nearly identical. Change the angle");
      if (score >= 0.7) notes.push(label + " share much of their wording. Review both arguments");
    });
    previous.push(key);
    if (/(?:^|\s)@\S/u.test(value))
      notes.push(field + " select the intended mention in the composer");
    let section = "## " + field + " · " + angle + "\n\n" + copy(row);
    const ordinary = plain(value);
    if (ordinary !== value) {
      const label = text(input.plainLabel, "plainLabel for the unstyled version");
      proseOf(ordinary, field + " plain");
      row.plain = { text: ordinary, ...measure(field + " plain", ordinary, LIMIT) };
      section += "\n\n### " + label + "\n\n" + copy(row.plain);
      notes.push(
        field +
          " contains math symbols. Explain screen reader and search risks and offer the plain copy",
      );
    }
    sections.push(section);
    return row;
  });
  distinct(
    posts.map((row) => row.angle),
    "angle",
  );
  const document = { posts };
  if (posts.some((row) => row.plain)) document.plainLabel = input.plainLabel;
  return finish(document, sections, input.before);
}

cli("posts", compile, (assert) => {
  const sample = {
    before: "发布前补齐",
    posts: [
      { angle: "经过", text: "猫来了。🐈‍⬛\n#黑猫" },
      { angle: "观察", text: "纸箱旁边有什么？" },
      { angle: "做法", text: "先看这里\n- 门口\n- 柜台" },
    ],
  };
  const first = (value, extra) =>
    compile({
      ...sample,
      ...extra,
      posts: [{ angle: "A", text: value }, ...sample.posts.slice(1)],
    });
  const result = first("猫\r\n😺");
  assert.equal(result.document.posts[0].count, 4);
  assert.equal(result.document.posts[0].codePoints, 3);
  assert.ok(result.markdown.includes("猫\n😺\n\x60\x60\x60\n4 / 3000"));
  assert.deepEqual(compile(result.document), result);
  first("a".repeat(2998) + "😺");
  assert.throws(() => first("a".repeat(2999) + "😺"), /3001 \/ 3000.*3000 code points/u);
  const styled = first("𝐀ℎ, 夏天 [日期]", { plainLabel: "普通字" });
  const row = styled.document.posts[0];
  assert.equal(row.plain.text, "Ah, 夏天 [日期]");
  assert.equal(row.count, row.plain.count + 1);
  assert.deepEqual(styled.document.missing, ["[日期]"]);
  assert.ok(styled.notes.some((s) => s.includes("[日期]")));
  assert.deepEqual(compile(styled.document), styled);
  assert.throws(() => first("𝐀"), /plainLabel/u);
  assert.throws(() => first("𝐀".repeat(1501), { plainLabel: "普通字" }), /3002/u);
  const gaps = first("[client] [date] [result]");
  assert.equal(gaps.document.missing.length, 3);
  first("C# 开发\nhttps://example.org/a_b?utm_source=site&src=__x__#page\n#开发 #Café");
  for (const bad of [
    "**bold**",
    "# Heading",
    "## hi",
    "_hi_",
    "*hi*",
    "~~x~~",
    "\x60foo\x60",
    "> hey",
    "• thing",
    "•门口",
    "1、门口",
    "https://example.org/only",
    "+ task",
    "* item",
    "1. list",
    "- [ ] task",
    "a\n---",
    "<b>text</b>",
    "[go](https://example.org)",
    "a\u200Bb",
    "a\uFEFFb",
    "a\u00ADb",
    "hi\n#猫 #猫",
    "hi\n#A #a",
    "hi\n#Café #CAFE\u0301",
    "hi\n#two words",
    "hi\n##",
    "hi\n#🐈",
    "hi\n#A-b",
    "hi\n#A_B",
    "hi\n#tag!",
    "hi\n#x,y",
    "hi\n＃猫",
    "hi\n#x#y",
    "hi\n#tag\nbody",
    "#tag",
  ])
    assert.throws(() => first(bad), Error, bad);
  assert.throws(() => compile({ ...sample, posts: sample.posts.slice(1) }), /three/u);
  assert.throws(() => first("纸箱旁边有什么！\n#箱子"), /nearly/u);
  const similar = "Only the left side of the counter is open for collecting books this week";
  assert.throws(
    () =>
      compile({
        ...sample,
        posts: [
          { angle: "A", text: similar },
          { angle: "B", text: similar + " too!" },
          sample.posts[2],
        ],
      }),
    /nearly/u,
  );
  return sample;
});
