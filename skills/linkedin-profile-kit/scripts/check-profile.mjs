#!/usr/bin/env node
import { block, cli, distinct, draft, text } from "./lib/draft.mjs";

function checkSuffix(s, field) {
  // Use a narrow local alphabet. The Help page doesn't enumerate supported scripts.
  if (!/^[A-Za-z0-9]+$/u.test(s) || /linkedin/iu.test(s)) {
    throw new Error(field + " needs a suffix using A-Z, a-z and 0-9 only, excluding LinkedIn");
  }
  if (s.length < 3) throw new Error(field + " needs at least 3 characters");
}

function compile(input) {
  const kind = input?.kind;
  if (kind !== "personal" && kind !== "company")
    throw new Error("kind must be personal or company");
  const company = kind === "company";
  const other = company
    ? ["headlines", "position", "experience", "urls", "availability"]
    : ["name", "taglines"];
  if (other.some((key) => key in input))
    throw new Error("keep personal and company fields separate");

  const { measure, finish, notes } = draft();
  const labels = {},
    counts = {},
    sections = [];
  const unverified = text(input.unverified, "unverified");
  if (/\p{N}/u.test(unverified))
    throw new Error("unverified must be a label without a guessed number");
  const document = { kind, unverified, labels };

  function section(key, number, limit, multiline = false) {
    const list = number === 1 ? [input[key]] : input[key];
    if (!Array.isArray(list) || list.length !== number) {
      throw new Error(key + " needs " + number + " choices");
    }
    labels[key] = text(input.labels?.[key], "labels." + key);
    const lines = [],
      sizes = [];
    const values = list.map((value, index) => {
      const id = number > 1 ? " " + "ABCDE"[index] : "";
      const field = key + id;
      const s = text(value, field, multiline);
      if (key === "urls") checkSuffix(s, field);
      const { count } = measure(field, s, limit);
      const size = count + " / " + (limit ?? unverified);
      if (company && key === "about" && count < 250) {
        notes.push(
          field + " is below the Page creation playbook's 250. Check when publishing a new Page",
        );
      }
      sizes.push(size);
      lines.push((id ? "###" + id + "\n\n" : "") + block(s) + "\n" + size);
      return s;
    });
    distinct(values, key);
    if (key === "about" && values[0].length >= values[1].length) {
      throw new Error("put the shorter About first and develop the full version");
    }
    document[key] = number === 1 ? values[0] : values;
    counts[key] = number === 1 ? sizes[0] : sizes;
    const intro = key === "urls" ? "\n\n> " + document.availability : "";
    sections.push("## " + labels[key] + intro + "\n\n" + lines.join("\n\n"));
  }

  if (company) {
    section("name", 1, 100);
    const folded = document.name
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");
    if (!folded || folded.includes("linkedin")) {
      throw new Error("use the actual organization name without variations of LinkedIn");
    }
    notes.push(
      "match the name against the supplied brand. Review spelling and any variation of LinkedIn manually",
    );
    section("taglines", 5, null);
    section("about", 2, 2000, true);
  } else {
    section("headlines", 5, 220);
    section("about", 2, 2600, true);
    section("position", 1, null);
    section("experience", 1, null, true);
    document.availability = text(input.availability, "availability");
    section("urls", 5, 100);
    notes.push("URL suffix availability is unknown. Try the candidates in public profile settings");
    notes.push("first and last names have no verified maximum and are not checked");
  }
  return finish({ ...document, counts }, sections, input.before);
}

cli("profile", compile, (assert) => {
  const common = {
    before: "Before publishing",
    unverified: "unconfirmed",
    about: ["Maps.", "I draw maps of the waterfront."],
  };
  const person = {
    ...common,
    kind: "personal",
    labels: {
      headlines: "Headlines",
      about: "About",
      position: "Role",
      experience: "Work",
      urls: "Suffixes",
    },
    headlines: ["😺".repeat(110), "Maps", "Waterfront", "A walk", "Along the river"],
    position: "[job title]",
    experience: "I draw maps.\r\n[route]",
    urls: ["map", "ink", "paper", "mapdesk", "a".repeat(100)],
    availability: "Availability is unknown. Try these in settings.",
  };
  const company = {
    ...common,
    kind: "company",
    name: "猫".repeat(100),
    labels: { name: "Name", taglines: "Taglines", about: "About" },
    taglines: ["Walk", "Map desk", "Following the river", "Walks in ink", "Paper"],
    about: ["Paper maps.", "😺".repeat(1000)],
  };
  assert.throws(() => compile({ ...person, unverified: "999" }), /guessed/u);
  const personal = compile(person);
  assert.deepEqual(personal.document.missing, ["[job title]", "[route]"]);
  assert.ok(personal.markdown.startsWith("## Before publishing"));
  assert.ok(personal.notes.some((s) => s.includes("[route]")));
  assert.ok(personal.notes.some((s) => s.includes("availability")));
  assert.equal(personal.document.counts.headlines[0], "220 / 220");
  assert.equal(personal.document.counts.about[0], "5 / 2600");
  assert.equal(personal.document.counts.urls[4], "100 / 100");
  assert.ok(personal.markdown.includes("3 / 100"));
  assert.deepEqual(compile(personal.document), personal);
  const page = compile(company);
  assert.ok(page.markdown.includes("100 / 100"));
  assert.equal(page.document.counts.about[1], "2000 / 2000");
  assert.ok(page.notes.some((s) => s.includes("250")));
  assert.ok(page.notes.some((s) => s.includes("taglines A has no verified maximum")));
  assert.deepEqual(compile(page.document), page);
  for (const s of [
    "ab",
    "a".repeat(101),
    "INk",
    "myLinkedIn",
    "ab cd",
    "a.b",
    "a-b",
    "a_b",
    "a/b",
    "abc?",
    "ábc",
    "猫猫猫",
    "abc\u200B",
    "https://www.linkedin.com/in/name",
  ]) {
    assert.throws(() => compile({ ...person, urls: [s, ...person.urls.slice(1)] }), Error, s);
  }
  for (const name of ["Linked In", "ＬｉｎｋｅｄＩｎ", "---", "x".repeat(101)]) {
    assert.throws(() => compile({ ...company, name }));
  }
  assert.throws(
    () => compile({ ...person, headlines: ["😺".repeat(110) + "!", ...person.headlines.slice(1)] }),
    /221/u,
  );
  assert.throws(() => compile({ ...company, about: ["a", "x".repeat(2001)] }), /2001/u);
  assert.throws(() => compile({ ...company, taglines: ["a", "A", "b", "c", "d"] }), /duplicate/u);
  assert.throws(() => compile({ ...person, urls: person.urls.slice(1) }), /5 choices/u);
  assert.throws(() => compile({ ...person, about: ["longer", "short"] }), /shorter/u);
  assert.throws(() => compile({ ...company, position: "role" }), /separate/u);
  assert.throws(() => compile({ ...person, availability: "" }), /availability/u);
  assert.throws(() => compile({ ...person, experience: "" }), /experience/u);
  compile({ ...person, about: ["a", "b".repeat(2600)] });
  assert.throws(() => compile({ ...person, about: ["a", "b".repeat(2601)] }), /2601/u);
  return person;
});
