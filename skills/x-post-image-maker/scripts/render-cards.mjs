#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cli } from "./lib/files.mjs";
import { cards } from "./lib/cards.mjs";

const render = (input, dir) => cards(input, dir, true);
cli("cards.json", render, (dir, assert) => {
  const rows = ["quote", "terminal", "note", "index"].map(layout => ({
    text: "Press & fold.\nKeep the printed edge facing you.", alt: "Folding instructions", layout,
  }));
  const spec = { cards: rows, credit: "Paper club", overviewAlt: "Four pairs of cards" };
  render(spec, dir);
  const files = rows.flatMap((_, i) => ["16x9", "4x5"].map(size => join(dir, "cards", `0${i + 1}-${size}.png`)));
  const original = files.map(file => readFileSync(file));
  const colors = { background: "#f6faf2", text: "#242230", accent: "#a50036" };
  const dark = { background: "#102040", text: "#fafafa", accent: "#ffc045" };
  const branded = rows.map((row, i) => i % 2 ? { ...row, colors: dark } : row);
  render({ ...spec, colors, cards: branded }, dir);
  files.forEach((file, i) => assert.ok(!readFileSync(file).equals(original[i]), file));
  const explicit = branded.map(row => ({ colors, ...row }));
  cards({ ...spec, cards: explicit }, dir, false);
  assert.throws(() => render({ ...spec, colors: { ...colors, text: colors.background } }, dir), /contrast/u);
  assert.throws(() => render({ ...spec, overviewAlt: "a".repeat(1001) }, dir), /1000/u);
  rows[0].text = "wrap ".repeat(250);
  assert.throws(() => render(spec, dir), /36px/u);
  rows[0].text = "\u{10FFFF}";
  assert.throws(() => render(spec, dir), /unsupported glyph/u);
  rows[0].text = "🐈\u200D🐈";
  assert.throws(() => render(spec, dir), /unsupported emoji/u);
});
