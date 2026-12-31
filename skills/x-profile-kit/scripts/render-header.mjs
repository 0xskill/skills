#!/usr/bin/env node
import { cli } from "./lib/files.mjs";
import { raster } from "./lib/art.mjs";
import { headerDesign, palettes, patterns } from "./lib/patterns.mjs";
import { HEIGHT, profile, safe, WIDTH } from "./lib/profile.mjs";

const render = (input, dir) => profile(input, dir, true);
cli("profile.json", render, (dir, assert) => {
  const input = {
    names: ["Paper", "Paper Club", "The Paper Club"],
    bios: ["We fold maps.", "A club for map folders.", "How to fold a map."],
    pinned: "Start with a straight edge.",
    header: { title: "Paper Club", subtitle: "How to fold a map", pattern: "folds", palette: "atlas" },
  };
  const testDesign = header => {
    const { pattern } = headerDesign(header);
    const { pixels } = raster(WIDTH, HEIGHT, pattern);
    let visible = false;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (!pixels[(y * WIDTH + x) * 4 + 3]) continue;
        visible = true;
        if (x >= safe.left && x < safe.right && y >= safe.top && y < safe.bottom) {
          assert.fail(`${header.pattern} inside text box at ${x},${y}`);
        }
      }
    }
    assert.ok(visible, header.pattern);
    render({ ...input, header }, dir);
  };
  for (const pattern of Object.keys(patterns)) {
    for (const palette of Object.keys(palettes)) testDesign({ ...input.header, pattern, palette });
  }
  const colors = { background: "#102040", title: "#fafafa", accent: "#ffc045" };
  const brand = { title: "Paper", subtitle: "Fold here", colors };
  assert.throws(() => render({ ...input, header: brand }, dir), /header.pattern/u);
  const custom = { ...brand, pattern: "tiles" };
  testDesign(custom);
  for (const [accent, reason] of [["red", /header.colors/u], ["#102040", /subtitle.*1\.00/u]]) {
    const header = { ...custom, colors: { ...colors, accent } };
    assert.throws(() => render({ ...input, header }, dir), reason);
  }
  input.header.title = "very long ".repeat(30);
  assert.throws(() => render(input, dir), /48px/u);
  input.header = { ...input.header, title: "Paper", subtitle: "wide ".repeat(50) };
  assert.throws(() => render(input, dir), /30px/u);
});
