#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cli } from "./lib/files.mjs";
import { calendar } from "./lib/calendar.mjs";

const check = (input, dir) => calendar(input, dir, false);
cli("calendar.json", check, (dir, assert) => {
  const input = {
    start: "2027-01-01", linkReason: "The map follows the directions.",
    posts: [
      { date: "2027-01-03", time: "10:45", format: "Tip", topic: 'A, "B"', text: "a\\b, c; d\nhttps://example.org/map" },
      { date: "2027-01-06", format: "Q", topic: "Maps", text: "地图🧑🏽‍🌾".repeat(30) },
    ],
  };
  calendar(input, dir, true);
  check(input, dir);
  for (const [name, key] of [
    ["calendar.csv", "10:45"], ["posts.md", "280"], ["calendar.ics", "104500"],
    ["calendar.ics", "END:VEVENT"], ["calendar.ics", "https"], ["calendar.ics", "\r\n "],
  ]) {
    const file = join(dir, name);
    const original = readFileSync(file, "utf8");
    assert.ok(original.includes(key));
    writeFileSync(file, original.replace(key, "broken"));
    assert.throws(() => check(input, dir), /calendar|posts/u);
    writeFileSync(file, original);
  }
});
