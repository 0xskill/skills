#!/usr/bin/env node
import { cli } from "./lib/files.mjs";
import { calendar, prepare } from "./lib/calendar.mjs";
import { serialize } from "./lib/ical.mjs";

const build = (input, dir) => calendar(input, dir, true);
cli("calendar.json", build, (dir, assert) => {
  const row = { date: "2028-02-29", format: "问答", topic: "纸张", text: "折".repeat(140) };
  const input = { start: "2028-02-16", posts: [row, { ...row, date: "2028-02-16", text: "Print." }] };
  build(input, dir);
  const { rows } = prepare(input);
  assert.equal(rows[1].count, 280);
  assert.equal(rows[0].date, input.start);
  for (const date of ["2028-02-15", "2028-03-01", "2028-02-30", "2027-02-29"]) {
    assert.throws(() => prepare({ ...input, posts: [{ ...row, date }] }), /date|outside/u);
  }
  assert.throws(() => prepare({ ...input, posts: [{ ...row, text: row.text + "!" }] }), /281/u);
  assert.throws(() => prepare({ ...input, posts: [{ ...row, time: "24:00" }] }), /HH:mm/u);
  assert.match(serialize([{ ...rows[1], time: "00:15" }], "Asia/Taipei"), /20280228T161500Z/u);
  for (const [date, time] of [["2027-03-14", "02:30"], ["2027-11-07", "01:30"]]) {
    assert.throws(() => serialize([{ ...rows[1], date, time }], "America/New_York"), /ambiguous/u);
  }
});
