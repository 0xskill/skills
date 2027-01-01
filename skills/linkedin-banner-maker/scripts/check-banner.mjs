#!/usr/bin/env node
import { copyFileSync, truncateSync } from "node:fs";
import { join } from "node:path";
import { rect } from "./lib/art.mjs";
import { banner, frames, preview } from "./lib/banner.mjs";
import { cli } from "./lib/files.mjs";
import { checkInk } from "./lib/ink.mjs";

const check = (input, dir) => banner(input, dir, false);
cli("banner.json", check, (dir, assert) => {
  const spec = {
    name: "Fold",
    pattern: ["buds", "orbits", "weave"],
    colors: "linen",
    headline: "Maps for walkers",
    url: "example.org",
  };
  assert.match(preview(frames.personal, false), /<circle /u);
  assert.match(preview(frames.company, false), /<rect .*rx="/u);
  const file = (name) => join(dir, name + ".png");
  banner(spec, dir, true);
  check(spec, dir);
  copyFileSync(file("banner-1"), file("source"));
  const company = { ...spec, target: "company", photo: "source.png" };
  banner(company, dir, true);
  check(company, dir);
  copyFileSync(file("banner-1"), file("small"));
  assert.throws(() => check({ ...spec, photo: "small.png" }, dir), /at least 1584/u);
  const invalid = (reason) => assert.throws(() => check(company, dir), reason);
  copyFileSync(file("banner-2"), file("banner-1"));
  invalid(/differs/u);
  copyFileSync(file("source"), file("banner-1"));
  invalid(/1512x256/u);
  truncateSync(file("banner-1"), 3000001);
  invalid(/exceeds/u);
  for (const frame of Object.values(frames)) {
    const [x, y, w, h] = frame.safe;
    for (const [a, b] of [
      [x - 1, y],
      [x + w, y],
      [x, y - 1],
      [x, y + h],
    ]) {
      assert.throws(() => checkInk(rect(a, b, 1, 1, "red"), frame, "test"), /margin/u);
    }
  }
});
