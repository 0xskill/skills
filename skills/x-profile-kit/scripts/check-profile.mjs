#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { cli } from "./lib/files.mjs";
import { checkInk, profile, profileText } from "./lib/profile.mjs";

const check = (input, dir) => profile(input, dir, false);
cli("profile.json", check, (dir, assert) => {
  const input = {
    names: ["好".repeat(50), "Map club", "Folds"],
    bios: ["a".repeat(160), "Fold paper", "Make maps"],
    pinned: "好".repeat(128) + " https://example.org/map",
    linkReason: "The pin carries the map so readers can print it.",
    header: { title: "Map club", pattern: "folds", palette: "atlas" },
  };
  profile(input, dir, true);
  check(input, dir);
  const colors = { background: "#ffffff", title: "#767676", accent: "#949494" };
  const brand = { title: "Map club", subtitle: "Field notes", pattern: "folds", colors };
  const invalid = (header, reason) => assert.throws(() => check({ ...input, header }, dir), reason);
  invalid({ title: "Map club", palette: "atlas" }, /header.pattern/u);
  invalid({ ...brand, pattern: "constructor" }, /header.pattern/u);
  invalid({ title: "Map club", pattern: "folds" }, /header.palette.*header.colors/u);
  invalid({ ...brand, palette: "atlas" }, /header.palette.*header.colors/u);
  invalid({ ...input.header, palette: "unknown" }, /header.palette/u);
  for (const value of [null, [], {}, { ...colors, title: "#fff" }, { ...colors, accent: "orange" }]) {
    invalid({ ...brand, colors: value }, /header.colors/u);
  }
  invalid({ ...brand, colors: { ...colors, title: "#777777" } }, /title.*4\.48.*4\.5/u);
  invalid({ ...brand, colors: { ...colors, accent: "#959595" } }, /subtitle.*2\.995.*3/u);
  profile({ ...input, header: brand }, dir, true);
  check({ ...input, header: brand }, dir);
  profile(input, dir, true);
  assert.match(profileText(input), /280 \/ 280/u);
  for (const key of ["names", "bios", "pinned"]) {
    const draft = structuredClone(input);
    if (key === "pinned") draft[key] += "!";
    else draft[key][0] += "!";
    assert.throws(() => profileText(draft), /has/u);
  }
  assert.throws(() => checkInk('<rect width="2" height="2"/>'), /reserved/u);
  writeFileSync(join(dir, "profile.md"), "incorrect counts");
  assert.throws(() => check(input, dir), /profile.md/u);
  writeFileSync(join(dir, "header.png"), "not a png");
  assert.throws(() => check(input, dir), /1500x500/u);
});
