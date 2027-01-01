#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { banner } from "./lib/banner.mjs";
import { cli } from "./lib/files.mjs";
import { testDesign } from "./lib/design-test.mjs";

const render = (input, dir) => banner(input, dir, true);
cli("banner.json", render, (dir, assert) => {
  const colors = { background: "#FFFFFF", text: "#151824", accent: "#284879" };
  const spec = {
    name: "Paper Club",
    headline: "How to fold a map",
    pattern: ["tiles", "waves", "steps"],
    colors,
  };
  const invalid = (changes, reason) =>
    assert.throws(() => render({ ...spec, ...changes }, dir), reason);
  invalid({ pattern: undefined }, /pattern/u);
  invalid({ pattern: ["waves", "waves", "tiles"] }, /distinct/u);
  invalid({ colors: undefined }, /colors/u);
  invalid({ art: "<text>Hi</text>" }, /art/u);
  testDesign(assert);
  for (const layout of ["signal", "verse", "tabs", "mosaic"]) {
    render({ ...spec, layout, target: "company" }, dir);
    const files = [1, 2, 3].map((i) =>
      readFileSync(join(dir, "banner-" + i + ".png")).toString("base64"),
    );
    assert.equal(new Set(files).size, 3);
  }
  render({ ...spec, colors: "reef", art: '<circle cx="50" cy="50" r="50"/>' }, dir);
  render({ ...spec, keywords: ["Maps", "Folds", "Paper"] }, dir);
  invalid({ headline: "paper ".repeat(200).trim() }, /36px/u);
  invalid({ name: "\u{10ffff}" }, /unsupported glyph/u);
  invalid({ keywords: ["A", "B", "C", "D"] }, /keywords/u);
  invalid({ keywords: ["A"], url: "example.org" }, /keywords/u);
  invalid({ target: "page" }, /company/u);
  for (const key of ["accent", "text"])
    invalid({ colors: { ...colors, [key]: "#EEEEEE" } }, /contrast/u);
});
