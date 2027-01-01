import { raster } from "./art.mjs";
import { drawing } from "./drawing.mjs";
import { palette, palettes } from "./ink.mjs";
import { motifs, pattern } from "./patterns.mjs";

export function testDesign(assert) {
  for (const name of Object.keys(palettes)) palette(name);
  assert.throws(() => palette("bogus"), /colors/u);
  assert.throws(() => pattern("bogus", palette("linen"), [0, 0, 100, 100]), /pattern/u);
  const renders = Object.keys(motifs).map((name) =>
    raster(100, 100, pattern(name, palette("reef"), [0, 0, 100, 100]))
      .asPng()
      .toString("base64"),
  );
  assert.ok(new Set(renders).size >= 8);
  for (const bad of [
    "<script/>",
    "<image/>",
    "<foreignObject/>",
    "<text/>",
    '<g onload="go()"/>',
    '<path d="M1 2" fill="url(#x)"/>',
    '<circle href="https://example.org"/>',
    '<circle r="8" style="fill:red"/>',
    "<g>&amp;</g>",
    "<g></g></svg>",
    "<g>words</g>",
    "<g><line/></path>",
    '<rect x="0" width="NaN"/>',
    '<g><rect width="10" height="2"/></g>!',
    '<g fill="red" fill="blue"/>',
    "<g/>",
    '<circle r="0"/>',
    '<path d="M0 0"/>',
    '<rect width="12" height="8" x="120"/>',
  ])
    assert.throws(() => drawing(bad, [0, 0, 100, 100], "test", "#000000"), /art/u);
  const svg = drawing(
    '<g fill="#f00"><rect x="-100" y="-100" width="300" height="300"/></g>',
    [10, 10, 50, 50],
    "test",
    "#000000",
  );
  const { pixels } = raster(80, 80, svg);
  for (const [x, y, v] of [
    [9, 9, 0],
    [10, 10, 255],
    [59, 59, 255],
    [60, 60, 0],
  ])
    assert.equal(pixels[(y * 80 + x) * 4 + 3], v);
}
