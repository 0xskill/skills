#!/usr/bin/env node
import { cli } from "./lib/files.mjs";
import { caption, slideshow } from "./lib/slides.mjs";

const render = (input, dir) => slideshow(input, dir, true);
cli("slides.json", render, (dir, assert) => {
  const spec = {
    series: "Fold guide", title: "😺".repeat(45), description: "a".repeat(4000),
    colors: { background: "#FFFFFF", text: "#12182C", accent: "#035548" },
    slides: [
      { role: "hook", layout: "headline", headline: "Where did the map key go?", body: "Find it before you fold." },
      { layout: "number", value: "2", headline: "Two edges to check" },
      { layout: "compare", headline: "Pick the edge", top: "Near the key", bottom: "Opposite the key" },
      { role: "cta", layout: "list", headline: "Try it", items: ["Fold from the far side.", "Look for the key."] },
    ],
  };
  render(spec, dir);
  assert.match(caption(spec), /90 \/ 90 UTF-16[\s\S]+4000 \/ 4000/u);
  for (const name of ["title", "description"]) {
    assert.throws(() => caption({ ...spec, [name]: spec[name] + "!" }), /UTF-16/u);
  }
  const invalid = (changes, reason) => assert.throws(() => render({ ...spec, ...changes }, dir), reason);
  invalid({ slides: Array(36).fill(spec.slides[0]) }, /35/u);
  invalid({ slides: [] }, /2–35/u);
  invalid({ slides: spec.slides.slice(1) }, /hook/u);
  for (const key of ["text", "accent"]) {
    invalid({ colors: { ...spec.colors, [key]: "#777777" } }, /contrast/u);
  }
  for (const [headline, reason] of [["word ".repeat(250).trim(), /44px/u], ["\u{10ffff}", /unsupported glyph/u],
    ["🐈\u200D🐈", /unsupported emoji/u]]) {
    invalid({ slides: [{ ...spec.slides[0], headline }, spec.slides.at(-1)] }, reason);
  }
});
