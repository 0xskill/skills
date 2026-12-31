#!/usr/bin/env node
import { copyFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { cli } from "./lib/files.mjs";
import { cards } from "./lib/cards.mjs";

const check = (input, dir) => cards(input, dir, false);
cli("cards.json", check, (dir, assert) => {
  const spec = { layout: "note", cards: [{ text: "Fold here.", alt: "Fold here." }], overviewAlt: "One pair" };
  cards(spec, dir, true);
  check(spec, dir);
  assert.throws(() => check({ ...spec, overviewAlt: "Changed." }, dir), /alt-text.md/u);
  assert.throws(() => check({ ...spec, layout: "quote" }, dir), /differs/u);
  const colors = { background: "#FFFFFF", text: "#101010", accent: "#949494" };
  const branded = { ...spec, colors };
  assert.throws(() => check(branded, dir), /differs/u);
  for (const value of [null, {}, "#ffffff", { ...colors, text: "#000" }, { ...colors, accent: 1 }]) {
    assert.throws(() => check({ ...spec, colors: value }, dir), /colors/u);
  }
  assert.throws(() => check({ ...spec, colors: { ...colors, text: "#777777" } }, dir), /text.*4\.48.*4\.5/u);
  const row = { ...spec.cards[0], colors: { ...colors, accent: "#959595" } };
  assert.throws(() => check({ ...branded, cards: [row] }, dir), /card 01.*accent.*2\.995.*3/u);
  cards(branded, dir, true);
  check({ ...spec, cards: [{ ...row, colors }] }, dir);
  assert.throws(() => check(spec, dir), /differs/u);
  cards(spec, dir, true);
  const file = name => join(dir, "cards", name + ".png");
  copyFileSync(file("01-4x5"), file("extra"));
  assert.throws(() => check(spec, dir), /unexpected/u);
  unlinkSync(file("extra"));
  copyFileSync(file("01-4x5"), file("01-16x9"));
  assert.throws(() => check(spec, dir), /1600x900/u);
  unlinkSync(file("01-16x9"));
  assert.throws(() => check(spec, dir), /found 1/u);
});
