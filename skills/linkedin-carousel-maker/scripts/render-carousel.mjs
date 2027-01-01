#!/usr/bin/env node
import { caption, carousel } from "./lib/carousel.mjs";
import { cli } from "./lib/files.mjs";
import { pageDesign } from "./lib/layouts.mjs";
import { fontBook } from "./lib/fonts.mjs";
import { palette } from "./lib/ink.mjs";
import { icon, icons } from "./lib/icons.mjs";
import { raster } from "./lib/art.mjs";
import { testDesign } from "./lib/design-test.mjs";

const render = (input, dir) => carousel(input, dir, true);
cli("carousel.json", render, (dir, assert) => {
  const cover = {
    layout: "cover",
    headline: "Where is the {{key}}?",
    body: "Look along the {{edge}}.",
  };
  const closing = {
    layout: "closing",
    headline: "Try folding the map.",
    body: "Keep the key facing out.",
    icon: "link",
    url: "https://example.org/a(b)?x=1&y=2",
  };
  const code = {
    layout: "code",
    headline: "Print the key",
    lines: ["if key:", "    print(key)"],
    body: "Keep the indentation.",
  };
  const tree = {
    layout: "tree",
    headline: "Map files",
    rows: ["maps/", "maps/key.txt", "maps/tools/", "maps/tools/print.py", "maps/a.svg"],
    highlight: 2,
  };
  const table = {
    layout: "table",
    headline: "Directions",
    rows: [
      ["Side", "Key"],
      ["Front", "Visible"],
      ["Back", "Hidden"],
    ],
    highlight: [2, 2],
  };
  const checks = {
    layout: "checks",
    headline: "Quick test",
    items: [
      { ok: true, text: "Key outside", detail: "Ready to read." },
      { ok: false, text: "Key inside" },
    ],
  };
  const quote = { layout: "quote", quote: "Keep the map key visible.", source: "Paper Club" };
  const stat = { layout: "stat", value: "12.5%", body: "Share of this sample." };
  const spec = {
    colors: "linen",
    pattern: "tiles",
    credit: "Paper Club",
    title: "😺".repeat(180),
    post: "😺".repeat(1500),
    pages: [
      cover,
      {
        layout: "points",
        headline: "Find the edges",
        icon: "star",
        items: ["Look left", "Look right", "Check the top", "Check the bottom"],
      },
      { layout: "step", value: "01", headline: "Make a fold", body: "Start opposite the key." },
      {
        layout: "compare",
        headline: "Which edge?",
        first: "Key side first hides the key.",
        second: "Other side first keeps it visible.",
      },
      code,
      tree,
      table,
      checks,
      quote,
      stat,
      closing,
    ],
  };
  const invalid = (changes, reason) =>
    assert.throws(() => render({ ...spec, ...changes }, dir), reason);
  invalid({ pattern: undefined }, /pattern/u);
  invalid({ colors: undefined }, /colors/u);
  testDesign(assert);
  render({ ...spec, format: "square" }, dir);
  assert.match(
    caption(spec),
    /180 code points · 360 UTF-16[\s\S]*1500 code points \/ 3000 · 3000 UTF-16/u,
  );
  assert.match(
    caption({ ...spec, title: "{{Map}}", post: "Try {{it}}" }),
    /3 code points[\s\S]*6 code points/u,
  );
  invalid({ title: " " }, /title/u);
  invalid({ post: spec.post + "!" }, /3000/u);
  invalid({ pages: [cover] }, /2–300/u);
  invalid({ pages: Array(301).fill(cover) }, /2–300/u);
  invalid({ pages: spec.pages.slice(1) }, /cover/u);
  invalid({ pages: spec.pages.slice(0, -1) }, /closing/u);
  for (const key of ["text", "accent"])
    invalid(
      { colors: { background: "#FFFFFF", text: "#141224", accent: "#572502", [key]: "#999999" } },
      /contrast/u,
    );

  const book = fontBook();
  const design = (page) =>
    pageDesign(
      book,
      { width: 1080, height: 1080, safe: [64, 48, 952, 984] },
      page,
      1,
      3,
      spec.credit,
      palette(spec.colors),
      spec.pattern,
    );
  const symbols = Object.keys(icons).map((name) => {
    const img = raster(48, 48, icon(name, 0, 0, 48, "#000000"));
    assert.ok(
      img.pixels.some((v) => v > 0),
      name,
    );
    return img.asPng().toString("base64");
  });
  assert.ok(new Set(symbols).size >= 16);
  const mono = book(" iW", "mono", "test");
  assert.equal(new Set(mono.map((g) => g.advance)).size, 1);
  const result = design(cover);
  assert.match(result.text, /Where is the key\?\nLook along the edge\./u);
  assert.notEqual(result.svg, design({ ...cover, headline: "Where is the key?" }).svg);
  assert.match(
    design({ ...code, lines: ["    first", "", "    last"] }).text,
    /\n    first\n\n    last/u,
  );
  assert.match(design(code).text, /\n    print\(key\)/u);
  assert.match(design(checks).text, /✓ Key outside[\s\S]*✗ Key inside/u);
  assert.equal(
    new Set(
      ["crown", "split", "poster", "base"].map(
        (composition) => design({ ...cover, composition }).svg,
      ),
    ).size,
    4,
  );
  design({ ...cover, art: '<circle cx="50" cy="50" r="42" fill="#ff0000"/>' });
  design({ ...table, highlight: 2, rows: Array(5).fill(["A", "B", "C", "D"]) });
  design({ ...code, lines: Array(8).fill("0123456789") });
  for (const url of [
    "http://example.org",
    "https://",
    "https://user@example.org",
    "https://example.org/a b",
    "javascript:alert(1)",
  ]) {
    assert.throws(() => design({ ...closing, url }), /https/u);
  }
  const long = "word ".repeat(500).trim();
  for (const page of [
    { ...cover, headline: long },
    { ...code, lines: [long] },
    { ...tree, rows: ["maps/", "maps/" + long] },
    {
      ...table,
      rows: [
        ["A", "B"],
        ["C", long],
      ],
    },
    { ...checks, items: [{ ok: true, text: long }] },
    { ...quote, quote: long },
    { ...stat, body: long },
  ])
    assert.throws(() => design(page), /cannot fit at/u);
  for (const [page, reason] of [
    [{ ...cover, headline: "\u{10ffff}" }, /unsupported glyph/u],
    [{ ...cover, headline: "{{key" }, /emphasis/u],
    [{ ...cover, icon: "unknown" }, /icon/u],
    [{ ...code, lines: Array(9).fill("a") }, /1–8/u],
    [{ ...tree, rows: ["root/", "wrong/a"] }, /parent/u],
    [{ ...table, rows: [["A", "B"], ["C"]] }, /column/u],
    [{ ...table, highlight: [4, 3] }, /highlight/u],
    [{ ...checks, items: [{ text: "A" }] }, /ok/u],
    [{ ...quote, source: undefined }, /source/u],
    [{ ...stat, value: "many" }, /number/u],
  ])
    assert.throws(() => design(page), reason);
});
