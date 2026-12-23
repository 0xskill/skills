#!/usr/bin/env node
// The film studio: start a film, look at it cheaply, check it, render it, give it sound, cut it.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { findBlender, runJob } from "./lib/blender.mjs";
import { ROUNDS, STYLES, chooseShots, faultsIn, fingerprint, posesAt, readFilm, review, timeline } from "./lib/film.mjs";
import { FOLEY } from "./lib/foley.mjs";
import { contactSheet, cutFilm, describe, facts, framesIn, master, shrink, tile } from "./lib/pictures.mjs";
import { DRUMS, VOICES, mixFilm, placing } from "./lib/score.mjs";
import { run, writeWav } from "./lib/sound/audio.mjs";
import { AMBIENCES } from "./lib/sound/names.mjs";

const STARTER = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "starter");
/** size: share of the film's width and height. Smaller sizes are scaled up when the film is cut. */
export const SPEEDS = {
  fine: { engine: "cycles", samples: 64, size: 1, what: "ray traced, full size, most light samples" },
  standard: { engine: "cycles", samples: 40, size: 1, what: "ray traced, full size" },
  saver: { engine: "cycles", samples: 32, size: 2 / 3, what: "ray traced at two thirds of the size, about half the time" },
  quick: { engine: "eevee", samples: 32, size: 1, what: "Blender's fast engine: flatter light, seconds a picture" },
};
const table = (items) => Object.entries(items).map(([name, v]) => `  ${name.padEnd(12)} ${Array.isArray(v) ? v[0] : v.what ?? v}`).join("\n");

const HELP = `Usage: node scripts/studio.mjs <command> <film folder> [shots] [options]

  doctor                       is Blender 5, FFmpeg and a graphics card there
  new <folder> --style clay    a small complete film to change (styles: ${STYLES.join(", ")})
  cast                         look/cast.jpg: everybody in CHARACTERS of cast.py from three sides
  check [shots]                no rendering, seconds a shot: who is out of the picture or hidden, hands that
                               do not reach, feet that slide, arms that go through things
  still <shot> --at 0.5,1.8    pictures of those seconds, look/<shot>-still.jpg  (--size 540 --samples 32)
  draft [shots]                every pose small: look/<shot>-draft.jpg, and draft.mp4 with sound when the whole
                               film is there  (--size 270 --samples 10)
  final [shots] --speed saver  every pose at full quality, goes on where it stopped. Runs check first and does not
                               render while arms go through things or feet hover  (--redo 2-3.5 for some seconds;
                               --minutes 9 stops in time for a tool that cuts long commands: run it again)
  sound                        sound.mjs becomes sound.wav
  cut                          film.mp4, film-small.mp4 (--small 8 megabytes), contact.jpg, cover.png
  cover --at 2.1 --shot s3     one more picture at any size  (--frame 1920x1080 --lens 24 --out wide.png)

Speeds for final:
${table(SPEEDS)}

Music voices:
${table(VOICES)}
Drums:
${table(DRUMS)}
Foley:
${table(FOLEY)}
Ambience:
${table(AMBIENCES)}

Needs Node.js 22+, FFmpeg, and Blender 5 or newer (set BLENDER if it is not in the usual place). STUDIO_CPU=1
renders on the processor while something else needs the graphics card.`;

const spanText = (p) => (p.end > p.start ? `${p.start.toFixed(2)}-${p.end.toFixed(2)} s` : `${p.start.toFixed(2)} s`);
const clock = (seconds) => (seconds < 90 ? `${Math.round(seconds)} s` : seconds < 5400 ? `${Math.round(seconds / 60)} min` : `${(seconds / 3600).toFixed(1)} h`);
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
/** `short` pixels on the film's shorter side. */
const sized = (film, short) => {
  const k = short / Math.min(film.width, film.height);
  return { width: even(film.width * k), height: even(film.height * k) };
};

const loggingJob = async (dir, shot, job, onLine) => {
  mkdirSync(join(dir, "look"), { recursive: true });
  const log = join(dir, "look", `${shot.id}.log`);
  try {
    await runJob(join(dir, "kit"), { project: resolve(dir), shot: shot.id, ...job }, { onLine, log });
  } catch (error) {
    error.message = `${shot.id}: ${error.message}\n(full log: ${log})`;
    throw error;
  }
};

/** Render poses of one shot into a folder; returns the mean seconds a picture took. */
const renderShot = async (dir, shot, job, onPose = () => {}) => {
  const times = [];
  await loggingJob(dir, shot, { mode: "render", ...job }, (line) => {
    if (line.pose !== undefined) {
      times.push(line.seconds);
      onPose(times);
    }
  });
  return times.length > 0 ? times.reduce((a, b) => a + b) / times.length : 0;
};

const recordFile = (dir, shot) => join(dir, "look", `${shot.id}-check.json`);
const recordOf = (dir, shot) => (existsSync(recordFile(dir, shot)) ? JSON.parse(readFileSync(recordFile(dir, shot), "utf8")) : {});
const keepRecord = (dir, shot, record) => {
  writeFileSync(recordFile(dir, shot), `${JSON.stringify(record, null, 2)}\n`);
  return record;
};
const versionOf = (dir, shot, film) => fingerprint(dir, shot.id, film, { check: shot.seconds, width: film.width, height: film.height });
const problemText = (p) => `${spanText(p).padEnd(12)} ${p.who}: ${p.what}`;

/** Look at every pose of a shot without rendering; the result is kept for `final` and `cut`. */
const checkShot = async (dir, film, shot) => {
  const madeFrom = versionOf(dir, shot, film);
  const poses = Array.from({ length: shot.count }, (_, f) => f);
  let found;
  await loggingJob(dir, shot, { mode: "check", poses, ...sized(film, 540) }, (line) => (found = line.check ?? found));
  return keepRecord(dir, shot, { ...recordOf(dir, shot), madeFrom, ...found });
};

/** Stops `final` while a shot has faults that can be repaired. */
const holdBack = async (dir, film, shots) => {
  const reviews = [];
  for (const shot of shots) {
    const kept = recordOf(dir, shot);
    const known = kept.madeFrom === versionOf(dir, shot, film);
    if (!known) console.log(`checking ${shot.id}`);
    const record = known ? kept : await checkShot(dir, film, shot);
    const result = review(record);
    keepRecord(dir, shot, { ...record, returned: result.returned });
    reviews.push({ shot, ...result });
  }
  const list = (some) => some.flatMap(({ shot, faults }) => faults.map((p) => `  ${shot.id}  ${problemText(p)}`)).join("\n");
  const back = reviews.filter((r) => !r.go);
  if (back.length > 0) {
    const round = Math.max(...back.map((r) => r.returned.length));
    throw new Error(`nothing rendered, these have to be repaired first (round ${round} of ${ROUNDS}):\n${list(back)}\nRepair every line in the shots, look at them with draft, then run final again. What is still there after ${ROUNDS} rounds is rendered as it is`);
  }
  const left = list(reviews);
  if (left) console.log(`Rendering with faults that ${ROUNDS} rounds did not remove. Name each one in your reply:\n${left}`);
};

const commands = {
  async doctor() {
    const { command, version } = findBlender();
    console.log(`Blender ${version.join(".")}  ${command}`);
    await runJob(join(STARTER, "kit"), { mode: "doctor", project: STARTER }, { onLine: (l) => console.log(l.gpu ? `Graphics card  ${l.card} (${l.gpu})` : "No graphics card Blender can use: Cycles runs on the processor, 5 to 20 times slower. Use --speed quick or saver.") });
    console.log(String(run("ffmpeg", ["-version"]).stdout).split("\n")[0]);
    run("ffprobe", ["-version"]);
  },

  new(dir, _, { style = "clay" }) {
    if (!STYLES.includes(style)) throw new Error(`unknown style "${style}": ${STYLES.join(", ")}`);
    if (existsSync(dir) && readdirSync(dir).length > 0) throw new Error(`${dir} exists and is not empty`);
    cpSync(STARTER, dir, { recursive: true });
    const file = join(dir, "film.json");
    writeFileSync(file, `${JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), style }, null, 2)}\n`);
    console.log(`${dir}: film.json (shots), cast.py (who is in it), shots/*.py (what happens), sound.mjs (music and sounds), kit/ (the tools).\nSee it: node ${process.argv[1]} draft ${dir}`);
  },

  async cast(dir, _, { samples = "48" }) {
    const film = readFilm(dir);
    const out = join(dir, "look", "cast");
    rmSync(out, { recursive: true, force: true });
    await renderShot(dir, { id: "cast" }, { module: "kit.sheet", out: resolve(out), poses: [0, 1, 2], engine: "cycles", samples: Number(samples), width: 1280, height: 720 });
    tile(framesIn(out), `${out}.jpg`, { columns: 1, width: 1280 });
    console.log(`${out}.jpg  ${film.style}: front, quarter and side`);
  },

  async check(dir, ids) {
    const film = readFilm(dir);
    let [count, faults] = [0, 0];
    for (const shot of chooseShots(film, ids)) {
      const { problems, heads } = await checkShot(dir, film, shot);
      const bad = faultsIn(problems);
      const size = Object.entries(heads).map(([who, [low, high]]) => `${who} ${Math.round(low * 100)}${high - low > 0.02 ? `-${Math.round(high * 100)}` : ""}%`);
      console.log(`${shot.id}  ${shot.seconds} s, ${problems.length === 0 ? "nothing wrong found" : `${problems.length} to look at`}. Head height in the picture: ${size.join(", ") || "nobody"}`);
      for (const p of problems) console.log(`${bad.includes(p) ? "!" : " "} ${problemText(p)}`);
      count += problems.length;
      faults += bad.length;
    }
    if (count === 0) return console.log("All clear. This only knows geometry: look at the pictures too.");
    console.log(`${count} to look at. ${faults > 0 ? `${faults} marked ! must go: final does not render with them. ` : ""}Of the others some may be meant (a head leaving the picture at the end of a shot).`);
  },

  async still(dir, ids, { at = "0", size = "540", samples = "32", lens }) {
    const film = readFilm(dir);
    for (const shot of chooseShots(film, ids)) {
      const out = join(dir, "look", `${shot.id}-still`);
      rmSync(out, { recursive: true, force: true });
      const poses = posesAt(at, shot, film.poses);
      const mean = await renderShot(dir, shot, { out: resolve(out), poses, engine: "cycles", samples: Number(samples), lens: lens && Number(lens), ...sized(film, Number(size)) });
      tile(framesIn(out), `${out}.jpg`, { columns: film.width > film.height ? 2 : 4, width: 2000 });
      console.log(`${out}.jpg  ${poses.map((p) => `${(p / film.poses).toFixed(2)} s`).join(", ")}  (${mean.toFixed(1)} s a picture)`);
    }
  },

  async draft(dir, ids, { size = "270", samples = "10" }) {
    const film = readFilm(dir);
    const frames = (id) => join(dir, "renders", "draft", id);
    for (const shot of chooseShots(film, ids)) {
      const poses = Array.from({ length: shot.count }, (_, f) => f);
      rmSync(frames(shot.id), { recursive: true, force: true });
      const mean = await renderShot(dir, shot, { out: resolve(frames(shot.id)), poses, engine: "cycles", samples: Number(samples), ...sized(film, Number(size)) });
      const wide = film.width > film.height;
      tile(framesIn(frames(shot.id)).filter((_, i) => i % (film.poses / 6) < 1), join(dir, "look", `${shot.id}-draft.jpg`), { columns: wide ? 6 : 9, width: 2000 });
      console.log(`${join(dir, "look", `${shot.id}-draft.jpg`)}  six pictures a second, ${mean.toFixed(1)} s a picture`);
    }
    const all = timeline(film);
    const missing = all.filter((s) => !existsSync(frames(s.id)) || framesIn(frames(s.id)).length !== s.count);
    if (missing.length > 0) return console.log(`draft.mp4 waits for ${missing.map((s) => s.id).join(", ")}`);
    const sound = existsSync(join(dir, "sound.mjs")) ? await commands.sound(dir) : null;
    cutFilm(all.flatMap((s) => framesIn(frames(s.id))), { ...film, ...sized(film, 540), out: join(dir, "draft.mp4"), sound, crf: 21 });
    console.log(describe(join(dir, "draft.mp4")));
  },

  async final(dir, ids, { speed = "standard", redo, samples, minutes }) {
    const until = minutes ? Date.now() / 1000 + Number(minutes) * 60 : undefined;
    const film = readFilm(dir);
    const { engine, size, ...rest } = SPEEDS[speed] ?? (() => { throw new Error(`unknown speed "${speed}": ${Object.keys(SPEEDS).join(", ")}`); })();
    const look = { engine, samples: Number(samples ?? rest.samples), width: even(film.width * size), height: even(film.height * size) };
    const chosen = chooseShots(film, ids);
    if (redo && chosen.length !== 1) throw new Error("--redo needs one shot: final <folder> s2 --redo 2-3.5");
    await holdBack(dir, film, chosen);
    const work = chosen.map((shot) => {
      const out = join(dir, "renders", "final", shot.id);
      const mark = join(out, "made-from.txt");
      const now = fingerprint(dir, shot.id, film, look);
      if (redo) for (const f of posesAt(redo, shot, film.poses)) rmSync(join(out, `${String(f).padStart(4, "0")}.png`), { force: true });
      else if (existsSync(mark) && readFileSync(mark, "utf8") !== now) {
        console.log(`${shot.id} changed since it was rendered: starting it again`);
        rmSync(out, { recursive: true });
      }
      mkdirSync(out, { recursive: true });
      writeFileSync(mark, now);
      const done = new Set(framesIn(out).map((f) => Number(basename(f, ".png"))));
      return { shot, out, poses: Array.from({ length: shot.count }, (_, f) => f).filter((f) => !done.has(f)) };
    }).filter((w) => w.poses.length > 0);
    let left = work.reduce((n, w) => n + w.poses.length, 0);
    console.log(left === 0 ? "every pose is already rendered" : `${left} pictures at ${look.width}x${look.height}, ${engine}, ${look.samples} samples`);
    let told = false;
    for (const { shot, out, poses } of work) {
      const mean = await renderShot(dir, shot, { out: resolve(out), poses, resume: true, until, ...look }, (times) => {
        left -= 1;
        if (!told && times.length === 3) told = console.log(`about ${times[2].toFixed(0)} s a picture here: the rest takes roughly ${clock(left * times[2])}`) ?? true;
      });
      if (until && Date.now() / 1000 > until && left > 0) return console.log(`paused after ${minutes} minutes: ${left} pictures left, roughly ${clock(left * mean)}. Run the same command again`);
      console.log(`${shot.id} done, ${mean.toFixed(1)} s a picture; ${left} pictures left${left > 0 ? `, roughly ${clock(left * mean)}` : ""}`);
    }
    console.log("Now: cut");
  },

  async sound(dir) {
    const film = readFilm(dir);
    const file = join(dir, "sound.mjs");
    if (!existsSync(file)) throw new Error(`${dir} has no sound.mjs`);
    const shots = timeline(film);
    const { default: plan } = await import(`${pathToFileURL(resolve(file)).href}?t=${Date.now()}`);
    const raw = join(dir, "sound-raw.wav");
    writeWav(raw, mixFilm(plan(placing(shots)), shots));
    master(raw, join(dir, "sound.wav"));
    rmSync(raw);
    console.log(`${join(dir, "sound.wav")}`);
    return join(dir, "sound.wav");
  },

  async cut(dir, _, { small = "8" }) {
    const film = readFilm(dir);
    const frames = timeline(film).map((s) => ({ s, files: existsSync(join(dir, "renders", "final", s.id)) ? framesIn(join(dir, "renders", "final", s.id)) : [] }));
    const missing = frames.filter(({ s, files }) => files.length !== s.count).map(({ s, files }) => `${s.id} (${files.length} of ${s.count})`);
    if (missing.length > 0) throw new Error(`not all rendered: ${missing.join(", ")}. Run final again; it goes on where it stopped`);
    const sound = existsSync(join(dir, "sound.mjs")) ? await commands.sound(dir) : null;
    const out = join(dir, "film.mp4");
    cutFilm(frames.flatMap((f) => f.files), { ...film, out, sound, mark: film.mark && join(dir, film.mark) });
    rmSync(join(dir, "film-small.mp4"), { force: true });
    if (facts(out).megabytes > Number(small)) shrink(out, join(dir, "film-small.mp4"), Number(small));
    contactSheet(out, join(dir, "contact.jpg"));
    const cover = film.cover ?? { shot: film.shots.at(-1).id, at: film.shots.at(-1).seconds };
    const { s, files } = frames.find((f) => f.s.id === cover.shot);
    cpSync(files[posesAt(String(cover.at), s, film.poses)[0]], join(dir, "cover.png"));
    for (const f of [out, join(dir, "film-small.mp4")].filter((x) => existsSync(x))) console.log(describe(f));
    console.log(`${join(dir, "contact.jpg")}\n${join(dir, "cover.png")}`);
    const left = timeline(film).flatMap((s) => faultsIn(recordOf(dir, s).problems).map((p) => `  ${s.id}  ${problemText(p)}`));
    if (left.length > 0) console.log(`Still wrong in this film. Name each one in your reply:\n${left.join("\n")}`);
  },

  async cover(dir, _, { shot: id, at = "0", frame, lens, out = "cover-wide.png", samples = "96" }) {
    const film = readFilm(dir);
    const [shot] = chooseShots(film, [id ?? film.shots.at(-1).id]);
    const [width, height] = (frame ?? "1920x1080").split("x").map(Number);
    if (!(width > 0 && height > 0)) throw new Error("--frame is a size such as 1920x1080 or 1080x1080");
    const folder = join(dir, "look", "cover");
    rmSync(folder, { recursive: true, force: true });
    await renderShot(dir, shot, { out: resolve(folder), poses: posesAt(at, shot, film.poses).slice(0, 1), engine: "cycles", samples: Number(samples), width: even(width), height: even(height), lens: lens && Number(lens) });
    cpSync(framesIn(folder)[0], join(dir, out));
    console.log(join(dir, out));
  },
};

const main = async () => {
  const text = { type: "string" };
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { help: { type: "boolean", short: "h" }, style: text, at: text, size: text, samples: text, lens: text, speed: text, redo: text, minutes: text, small: text, shot: text, frame: text, out: text } });
  const [command, dir, ...ids] = positionals;
  if (values.help || !command) return console.log(HELP);
  if (!Object.hasOwn(commands, command)) throw new Error(`unknown command "${command}"; see --help`);
  if (command !== "doctor" && !dir) throw new Error(`${command} needs the film's folder`);
  await commands[command](dir, ids, values);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  });
}
