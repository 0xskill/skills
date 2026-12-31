// RFC 5545 subset for one-shot events. Floating times carry no invented time zone.
import { createHash } from "node:crypto";

export const day = 86400000;

export function dateNumber(text) {
  const value = Date.parse(`${text}T00:00:00Z`);
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(text) ||
      !Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== text) {
    throw new Error(`invalid date ${text}, use YYYY-MM-DD`);
  }
  return value;
}

function utc(value) {
  return new Date(value).toISOString().replace(/[-:]/gu, "").slice(0, 15) + "Z";
}

// Test the offsets on both sides of the requested wall time. A clock change
// can map a wall time to zero or two instants. Never pick one silently.
function zoned(date, time, timeZone) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  function wall(instant) {
    const p = Object.fromEntries(fmt.formatToParts(instant).map(part => [part.type, part.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  }
  const wanted = Date.parse(`${date}T${time}:00Z`);
  const possible = new Set();
  for (const sample of [wanted - day, wanted, wanted + day]) {
    const candidate = wanted - (wall(sample) - sample);
    if (wall(candidate) === wanted) possible.add(candidate);
  }
  if (possible.size !== 1) throw new Error(`ambiguous or nonexistent time ${date} ${time} in ${timeZone}`);
  return utc([...possible][0]);
}

function event({ date, time, format, topic, text, count }, i, zone) {
  const dateKey = date.replaceAll("-", "");
  const start = time ? (zone ? zoned(date, time, zone) : dateKey + "T" + time.replace(":", "") + "00") : dateKey;
  const key = JSON.stringify([start, i, format, topic, text]);
  const uid = createHash("sha256").update(key).digest("hex") + "@x-content-calendar.local";
  return { uid, start, summary: `${format} · ${topic}`, text, count: String(count) };
}

function escapeText(value) {
  return value.replace(/[\\;,]/gu, "\\$&").replaceAll("\n", "\\n");
}

function fold(line) {
  let bytes = 0, result = "";
  for (const char of line) {
    const n = Buffer.byteLength(char);
    if (bytes + n > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    bytes += n;
    result += char;
  }
  return result + "\r\n";
}

const preamble = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//0xskill//X Content Calendar//EN"];

export function serialize(rows, zone) {
  const stamp = utc(Date.now());
  const lines = [...preamble];
  rows.forEach((row, i) => {
    const e = event(row, i, zone);
    lines.push("BEGIN:VEVENT", "UID:" + e.uid, "DTSTAMP:" + stamp,
      (row.time ? "DTSTART:" : "DTSTART;VALUE=DATE:") + e.start,
      "SUMMARY:" + escapeText(e.summary), "DESCRIPTION:" + escapeText(e.text),
      "X-WEIGHTED-COUNT:" + e.count, "END:VEVENT");
  });
  return [...lines, "END:VCALENDAR"].map(fold).join("");
}

function unescapeText(text) {
  if (/\\(?:[^\\;,n]|$)|(?<!\\)[;,]/u.test(text.replaceAll("\\\\", ""))) {
    throw new Error("invalid iCalendar TEXT escape");
  }
  return text.replace(/\\([\\;,n])/gu, (_, c) => c === "n" ? "\n" : c);
}

// Parse only the schema this builder emits. Reject extra properties and events.
export function checkIcs(data, rows, zone) {
  const physical = data.split("\r\n");
  if (physical.pop() !== "" || physical.some(s => !s || /[\r\n]/u.test(s) || Buffer.byteLength(s) > 75)) {
    throw new Error("calendar.ics needs CRLF lines of at most 75 bytes");
  }
  const lines = physical.join("\r\n").replaceAll("\r\n ", "").split("\r\n");
  let cursor = 0;
  function expect(line) {
    if (lines[cursor++] !== line) throw new Error(`calendar.ics expected ${line} at line ${cursor}`);
  }
  function property(name) {
    const line = lines[cursor++];
    if (!line?.startsWith(name + ":")) throw new Error(`calendar.ics expected ${name} at line ${cursor}`);
    return line.slice(name.length + 1);
  }
  preamble.forEach(expect);
  const ids = new Set();
  rows.forEach((row, i) => {
    expect("BEGIN:VEVENT");
    const uid = property("UID");
    if (!uid || ids.has(uid)) throw new Error("missing or duplicate UID");
    ids.add(uid);
    const stamp = property("DTSTAMP");
    const iso = stamp.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/u, "$1-$2-$3T$4:$5:$6Z");
    if (!Number.isFinite(Date.parse(iso)) || utc(iso) !== stamp) throw new Error("invalid DTSTAMP");
    const start = property(row.time ? "DTSTART" : "DTSTART;VALUE=DATE");
    const summary = unescapeText(property("SUMMARY"));
    const text = unescapeText(property("DESCRIPTION"));
    const count = property("X-WEIGHTED-COUNT");
    expect("END:VEVENT");
    const expected = event(row, i, zone);
    for (const [field, value] of Object.entries({ uid, start, summary, text, count })) {
      if (value !== expected[field]) throw new Error(`calendar.ics event ${i + 1} disagrees on ${field}`);
    }
  });
  expect("END:VCALENDAR");
  if (cursor !== lines.length) throw new Error("unexpected calendar.ics data");
}
