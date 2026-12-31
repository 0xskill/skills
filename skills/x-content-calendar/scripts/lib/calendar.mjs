import { readFileSync } from "node:fs";
import { join } from "node:path";
import { block, copy, output } from "./files.mjs";
import { measurePost, STANDARD_LIMIT } from "./x-text.mjs";
import { checkIcs, dateNumber, day, serialize } from "./ical.mjs";

function csv(rows) {
  const fields = ["date", "time", "format", "topic", "text", "count"];
  const quote = value => `"${String(value).replaceAll('"', '""')}"`;
  const records = rows.map(row => fields.map(key => quote(row[key])).join(","));
  return [fields.join(","), ...records].join("\r\n") + "\r\n";
}

function markdown(rows, zone, reason) {
  const sections = rows.map(({ date, time, format, topic, text, count }) => {
    const when = [date, time, time && zone].filter(Boolean).join(" ");
    return `## ${when} · ${format} · ${topic}\n\n${block(text)}\n${count} / ${STANDARD_LIMIT}`;
  });
  if (reason) sections.push("> " + reason);
  return sections.join("\n\n") + "\n";
}

export function prepare(input) {
  const start = dateNumber(input.start);
  const zone = input.timeZone === undefined ? "" : copy(input.timeZone, "timeZone");
  if (zone) new Intl.DateTimeFormat("en", { timeZone: zone }).format(start);
  if (!Array.isArray(input.posts) || !input.posts.length) throw new Error("supply posts for the two-week window");
  let linked = false;
  const rows = input.posts.map(({ date, time = "", format, topic, text }, i) => {
    const label = `post ${i + 1}`;
    const offset = (dateNumber(date) - start) / day;
    if (offset < 0 || offset >= 14) throw new Error(`${label} falls outside the 14 days starting ${input.start}`);
    if (typeof time !== "string" || (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(time))) {
      throw new Error(`${label} time must be HH:mm or empty`);
    }
    const body = copy(text, label, true);
    const { count, links } = measurePost(body);
    if (count > STANDARD_LIMIT) throw new Error(`${label} is ${count} / ${STANDARD_LIMIT}`);
    if (links.length) linked = true;
    return { date, time, format: copy(format, label + " format"), topic: copy(topic, label + " topic"), text: body, count };
  });
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const reason = linked ? copy(input.linkReason, "linkReason") : "";
  return { rows, zone, reason };
}

export function calendar(input, dir, write) {
  const { rows, zone, reason } = prepare(input);
  const name = "calendar.ics";
  const data = write ? serialize(rows, zone) : readFileSync(join(dir, name), "utf8");
  checkIcs(data, rows, zone);
  if (write) output(dir, name, data, true);
  output(dir, "calendar.csv", csv(rows), write);
  output(dir, "posts.md", markdown(rows, zone, reason), write);
  console.log(`OK ${write ? "wrote" : "checked"} ${rows.length} posts and events, ${rows.filter(r => !r.time).length} without times, limit ${STANDARD_LIMIT}`);
}
