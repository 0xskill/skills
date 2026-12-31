#!/usr/bin/env node
import { copyFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cli } from "./lib/files.mjs";
import { checkInk } from "./lib/layouts.mjs";
import { slideshow } from "./lib/slides.mjs";

const verify = (input, dir) => slideshow(input, dir, false);
cli("slides.json", verify, (dir, assert) => {
  const spec = {
    series: "Paper", title: "Fold guide", description: "Keep the key visible.",
    slides: [
      { role: "hook", layout: "headline", headline: "Where is the key?", body: "Check the edges." },
      { role: "summary", layout: "headline", headline: "Key facing out", body: "Fold from the far edge." },
    ],
  };
  slideshow(spec, dir, true);
  verify(spec, dir);
  const page = name => join(dir, "slides", name);
  const broken = reason => assert.throws(() => verify(spec, dir), reason);
  for (const [x, y] of [[79, 300], [900, 300], [300, 199], [300, 1480]]) {
    assert.throws(() => checkInk(`<rect x="${x}" y="${y}" width="1" height="1"/>`, "test"), /margin/u);
  }
  writeFileSync(join(dir, "caption.md"), "edited");
  broken(/caption.md/u);
  copyFileSync(page("01.png"), page("03.png"));
  broken(/unexpected/u);
  unlinkSync(page("03.png"));
  copyFileSync(page("02.jpg"), page("01.jpg"));
  broken(/01.jpg differs/u);
  copyFileSync(page("02.png"), page("01.png"));
  broken(/01.png differs/u);
  copyFileSync(join(dir, "overview.png"), page("01.png"));
  broken(/1080x1920/u);
  unlinkSync(page("01.png"));
  broken(/missing/u);
});
