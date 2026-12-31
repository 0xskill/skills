#!/usr/bin/env node
import { block, bound, cli, distinct, text } from "./lib/draft.mjs";

const USERNAME_MIN = 2;
const USERNAME_MAX = 24;
const BIO_MAX = 80;
const withUnit = count => count + " UTF-16";

function profileLimits(bounds = {}) {
  if (!bounds || typeof bounds !== "object" || Array.isArray(bounds)) throw new Error("bounds must be an object");
  const { usernameMin = USERNAME_MIN, usernameMax = USERNAME_MAX, bioMax = BIO_MAX, bioMaxSource, ...extra } = bounds;
  if (Object.keys(extra).length) {
    throw new Error("bounds accepts only usernameMin, usernameMax, bioMax and bioMaxSource");
  }
  bound(usernameMin, "usernameMin");
  bound(usernameMax, "usernameMax");
  bound(bioMax, "bioMax");
  if (usernameMin < USERNAME_MIN || usernameMax > USERNAME_MAX || usernameMin > usernameMax) {
    throw new Error(`usernameMin and usernameMax must form a range within ${USERNAME_MIN}–${USERNAME_MAX}`);
  }
  if (bioMax > BIO_MAX) {
    if (bioMaxSource !== "buyer-edit-profile") {
      throw new Error(`bioMax above ${BIO_MAX} requires bioMaxSource "buyer-edit-profile" from the buyer's Edit profile screen`);
    }
  } else if (bioMaxSource !== undefined) {
    throw new Error(`use bioMaxSource only for a bioMax above ${BIO_MAX}`);
  }
  return { usernameMin, usernameMax, bioMax };
}

function compile(input) {
  const { usernameMin, usernameMax, bioMax } = profileLimits(input?.bounds);
  const notes = [], summary = [], counts = {};
  if (bioMax > BIO_MAX) {
    notes.push(`using bio limit ${bioMax} from the buyer's Edit profile screen for this account. The Help Center limit is ${BIO_MAX}`);
  }
  function candidates(field, max) {
    const list = input?.[field];
    const handles = field === "usernames";
    if (!Array.isArray(list) || (handles ? list.length < 8 : list.length !== 3)) {
      throw new Error(field + (handles ? " needs at least eight choices" : " needs three choices"));
    }
    const values = list.map((value, i) => {
      const label = field + "[" + i + "]";
      const s = text(value, label, field === "bios");
      if (handles && (!/^[\p{L}\p{N}_.]+$/u.test(s) || s.endsWith("."))) {
        throw new Error(label + " use letters, numbers, underscores or periods. Omit @ and any final period");
      }
      if (handles && s.length < usernameMin) throw new Error(`${label} has ${s.length} UTF-16 units, minimum ${usernameMin}`);
      if (s.length > max) throw new Error(`${label} exceeds the limit (${s.length} / ${max} UTF-16)`);
      return s;
    });
    distinct(values, field);
    counts[field] = values.map(s => `${s.length} / ${max}`);
    summary.push(field + " " + counts[field].map(withUnit).join(", "));
    return values;
  }

  const usernames = candidates("usernames", usernameMax);
  const nicknames = candidates("nicknames", 30);
  const bios = candidates("bios", bioMax);
  const availability = text(input.availability, "availability");
  const eligibility = text(input.eligibility, "eligibility");
  const linkLine = text(input.linkLine, "linkLine");
  const document = { usernames, nicknames, bios, availability, eligibility, linkLine, counts, unit: "UTF-16" };
  if (input.bounds) document.bounds = input.bounds;
  const sections = [`## @\n\n> ${availability}\n\n` + usernames.map((s, i) =>
    "- `" + s + "`" + ` · ${withUnit(counts.usernames[i])}`).join("\n")];
  nicknames.forEach((name, i) => {
    const nick = block(name) + "\n" + withUnit(counts.nicknames[i]);
    const bio = block(bios[i]) + "\n" + withUnit(counts.bios[i]);
    sections.push(`## ${"ABC"[i]}\n\n${nick}\n\n${bio}`);
  });
  sections.push(`## 🔗\n\n> ${eligibility}\n\n${block(linkLine)}`);
  notes.push("availability is unknown. Try candidates in the app before choosing");
  return { document, notes, summary, markdown: sections.join("\n\n") + "\n" };
}

cli("profile", compile, assert => {
  const sample = {
    usernames: ["ink", "fold.me", "maps_2", "tin", "paper", "map", "walk", "folds"],
    nicknames: ["😺".repeat(15), "Maps", "小地图"],
    bios: ["Maps to fold", "Fold it", "Paper 😺"],
    availability: "Try in the app. Availability unknown.",
    eligibility: "A website needs 1,000 followers or a Registered Business Account.",
    linkLine: "Leave blank.",
  };
  function first(field, value, bounds) {
    return compile({ ...sample, [field]: [value, ...sample[field].slice(1)], bounds });
  }
  assert.throws(() => first("usernames", "a"), /minimum 2/u);
  for (const n of [2, 24]) {
    const { document, markdown } = first("usernames", "a".repeat(n));
    assert.equal(document.counts.usernames[0], `${n} / 24`);
    assert.ok(markdown.includes(`\`${"a".repeat(n)}\` · ${n} / 24 UTF-16`));
  }
  assert.throws(() => first("usernames", "a".repeat(25)), /25 \/ 24/u);
  const full = "😺".repeat(40);
  const { document, markdown, notes } = first("bios", full);
  assert.equal(document.counts.nicknames[0], "30 / 30");
  assert.equal(document.counts.bios[0], "80 / 80");
  assert.equal(document.counts.bios[2], "8 / 80");
  assert.ok(markdown.includes("80 / 80 UTF-16"));
  assert.equal(notes.length, 1);
  assert.deepEqual(compile(document).document, document);
  assert.throws(() => first("bios", full + "!"), /81 \/ 80/u);

  const higher = { bioMax: 100, bioMaxSource: "buyer-edit-profile" };
  const extended = first("bios", full + "!", higher);
  assert.equal(extended.document.counts.bios[0], "81 / 100");
  assert.ok(extended.markdown.includes("81 / 100 UTF-16"));
  assert.deepEqual(extended.document.bounds, higher);
  assert.deepEqual(compile(extended.document), extended);
  assert.equal(extended.notes.filter(note => /100.*buyer.*Edit profile/u.test(note)).length, 1);
  first("bios", "x".repeat(100), higher);
  assert.throws(() => first("bios", "x".repeat(101), higher), /101 \/ 100/u);
  assert.throws(() => first("usernames", "a".repeat(25), higher), /25 \/ 24/u);
  for (const value of ["a.", "@x", "a b", "a-b", "🐈", "MAP", "a/b", "a\nb"]) {
    assert.throws(() => first("usernames", value));
  }
  assert.throws(() => compile({ ...sample, usernames: sample.usernames.slice(1) }), /eight/u);
  assert.throws(() => compile({ ...sample, nicknames: ["A".repeat(31), "B", "C"] }), /31 \/ 30/u);
  assert.throws(() => compile({ ...sample, bios: ["紙", "紙", "a"] }), /duplicate/u);
  for (const bounds of [
    { usernameMin: 1 }, { usernameMax: 25 }, { usernameMin: 4 }, { usernameMax: 6 },
    { bioMax: 11 }, { bioMax: -4 }, { name: 6 }, { bioMax: 100 },
    { bioMaxSource: "buyer-edit-profile" }, { bioMax: 100, bioMaxSource: "guess" },
  ]) {
    assert.throws(() => compile({ ...sample, bounds }));
  }
  compile({ ...sample, bounds: { usernameMin: 3, usernameMax: 7, bioMax: 12 } });
  return sample;
});
