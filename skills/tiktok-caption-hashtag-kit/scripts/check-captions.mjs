#!/usr/bin/env node
import { block, bound, cli, distinct, text } from "./lib/draft.mjs";

const limit = 2200;
const fold = s => s.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ");

function compile(input) {
  if (!Array.isArray(input?.captions) || input.captions.length !== 3) throw new Error("supply three captions");
  const maxTags = bound(input.maxTags, "maxTags");
  const notes = [], summary = [], sections = [];
  const captions = input.captions.map((row, i) => {
    const id = "ABC"[i];
    const field = key => text(row?.[key], id + " " + key, key === "body");
    const angle = field("angle"), query = field("query"), source = field("source"), origin = field("origin");
    if (!["buyer", "guess"].includes(source)) throw new Error(id + " source must be buyer or guess");
    const firstLine = field("firstLine"), body = field("body");
    if (/[#＃]/u.test(firstLine + body)) throw new Error(id + " put every hashtag in tags");
    if (!Array.isArray(row.tags) || !row.tags.length) throw new Error(id + " needs tags");
    const tags = row.tags.map((value, j) => {
      const tag = text(value, id + " tag " + (j + 1));
      if (!/^#[\p{L}\p{N}][\p{L}\p{N}\p{M}]*$/u.test(tag) || /\p{Default_Ignorable_Code_Point}|\u20E3/u.test(tag)) {
        throw new Error(id + " tag " + (j + 1) + " needs # and letters or numbers, without punctuation or spaces");
      }
      return tag;
    });
    distinct(tags, id + " tag");
    const tagCount = tags.length;
    if (maxTags !== undefined && tagCount > maxTags) throw new Error(id + " exceeds supplied maxTags " + maxTags);
    const caption = [firstLine, body, tags.join(" ")].join("\n");
    const count = caption.length;
    if (count > limit) throw new Error(`${id} ${count} / ${limit} UTF-16`);
    const hasQuery = fold(firstLine).includes(fold(query));
    if (!hasQuery) notes.push(id + " first line lacks the search phrase");
    if (caption.includes("@")) notes.push(id + " verify mention spelling, spacing and permissions in the app");
    const line = `${count} / ${limit} UTF-16 · # × ${tagCount}`;
    sections.push(`## ${id} · ${angle}\n\n> 🔎 ${query} — ${origin}\n\n${block(caption)}\n${line}`);
    summary.push(`${id} ${line} · first-line match=${hasQuery}`);
    return { angle, query, source, origin, firstLine, body, tags, count, tagCount, hasQuery };
  });
  distinct(captions.map(row => row.angle), "angle");
  distinct(captions.map(row => row.firstLine), "first line");
  if (maxTags === undefined) notes.push("no verified universal hashtag cap. Confirm the number in the app");
  const document = { limit, unit: "UTF-16", captions };
  if (maxTags !== undefined) document.maxTags = maxTags;
  return { document, notes, summary, markdown: sections.join("\n\n") + "\n" };
}

cli("captions", compile, assert => {
  const captions = ["Fold the map", "Where is the map?", "A map in your pocket"].map(firstLine => ({
    angle: firstLine, firstLine, body: "😺", query: "map", source: "buyer", origin: "Your phrase",
    tags: ["#图", "#Map"],
  }));
  const sample = { captions };
  function first(changes, options) {
    return compile({ ...options, captions: [{ ...captions[0], ...changes }, ...captions.slice(1)] });
  }
  assert.equal(first({}).document.captions[0].count, 23);
  assert.equal(first({ body: "a\r\nb" }).document.captions[0].count, 24);
  assert.ok(first({ query: "atlas" }).notes.some(s => s.includes("first line")));
  const full = "a".repeat(limit - 23) + "😺";
  assert.equal(first({ body: full }).document.captions[0].count, limit);
  assert.throws(() => first({ body: full + "!" }), /2201/u);
  assert.throws(() => first({}, { maxTags: 1 }), /maxTags/u);
  assert.throws(() => first({ body: "Try #maps" }), /tags/u);
  assert.throws(() => first({ firstLine: "one\ntwo" }), /line break/u);
  assert.throws(() => first({ source: "popular" }), /source/u);
  assert.throws(() => first({ tags: ["#Café", "#CAFE\u0301"] }), /duplicate/u);
  for (const bad of ["#a b", "##", "#", "#a,b", "#x-y", "#a_b", "#😺", "#x\u200D", "abc"]) {
    assert.throws(() => first({ tags: [bad] }), /tag/u);
  }
  return sample;
});
