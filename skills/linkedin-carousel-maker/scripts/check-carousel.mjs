#!/usr/bin/env node
import { copyFileSync, readFileSync, truncateSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { carousel, layoutNotes } from "./lib/carousel.mjs";
import { cli } from "./lib/files.mjs";

const verify = (input, dir) => carousel(input, dir, false);
cli("carousel.json", verify, (dir, assert) => {
  const spec = {
    credit: "Paper Club",
    pattern: "waves",
    colors: "reef",
    title: "Map folds",
    post: "Keep the key visible.\n😺",
    pages: [
      { layout: "cover", headline: "Where is the {{key}}?", url: "https://example.org/by(a)" },
      { layout: "closing", headline: "Fold from the far edge.", url: "https://example.org/end" },
    ],
  };
  const step = { layout: "step" };
  assert.equal(layoutNotes([step, step, ...spec.pages, step, step]).length, 0);
  assert.equal(layoutNotes([step, step, step, step]).length, 1);
  carousel(spec, dir, true);
  verify(spec, dir);
  const pdf = join(dir, "carousel.pdf"),
    post = join(dir, "post.md");
  const page = (n) => join(dir, "pages", "00" + n + ".png");
  const invalid = (reason) => assert.throws(() => verify(spec, dir), reason);
  const original = readFileSync(pdf);
  writeFileSync(pdf, "%PDF-1.4\nSome other PDF");
  invalid(/这个 PDF 不是 render-carousel.mjs 写的/u);
  assert.throws(
    () => verify({ ...spec, pattern: undefined }, dir),
    /这个 PDF 不是 render-carousel.mjs 写的/u,
  );
  writeFileSync(pdf, original);
  assert.throws(() => verify({ ...spec, pattern: undefined }, dir), /pattern/u);
  assert.throws(
    () => verify({ ...spec, pages: [spec.pages[0], { ...spec.pages[1], url: undefined }] }, dir),
    /url/u,
  );
  for (const [from, to, reason] of [
    [
      Buffer.from("https://example.org/end").toString("hex"),
      Buffer.from("https://example.org/abc").toString("hex"),
      /url/u,
    ],
    ["/Count 2", "/Count 3", /page count/u],
    ["1080 1350", "1080 1349", /dimensions/u],
    ["/Art Do", "/Bit Do", /differs/u],
  ]) {
    const data = Buffer.from(original);
    const offset = data.lastIndexOf(from);
    assert.ok(offset > 0);
    data.write(to, offset);
    writeFileSync(pdf, data);
    invalid(reason);
  }
  truncateSync(pdf, 100000001);
  invalid(/100 MB/u);
  writeFileSync(pdf, original);
  const md = readFileSync(post, "utf8");
  assert.doesNotMatch(md, /\{\{/u);
  assert.ok(md.includes(spec.pages[0].url));
  assert.match(md, /Fold from the far edge\./u);
  writeFileSync(post, md.replace("9 code points", "8 code points"));
  invalid(/post.md/u);
  writeFileSync(post, md.replace("3000", "3001"));
  invalid(/post.md/u);
  copyFileSync(page(1), page(3));
  invalid(/unexpected/u);
  unlinkSync(page(3));
  copyFileSync(page(2), page(1));
  invalid(/001.png differs/u);
  copyFileSync(join(dir, "overview.png"), page(1));
  invalid(/1080x1350/u);
  unlinkSync(page(1));
  invalid(/missing/u);
});
