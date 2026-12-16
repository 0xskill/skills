#!/usr/bin/env node
// Lint, check and render a HyperFrames project to MP4, then verify the file and write a contact
// sheet (one PNG with evenly spaced frames) to look at. Zero dependencies; needs Node >= 22,
// FFmpeg/FFprobe on PATH and network access the first time npx fetches hyperframes.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const HYPERFRAMES = "hyperframes@0.9.33";
const QUALITIES = ["draft", "looks", "high"];

const HELP = `Usage: node scripts/render.mjs <project-dir> [options]

Runs, in order: hyperframes lint -> hyperframes check -> hyperframes render, then
probes the MP4 with ffprobe and writes a contact sheet PNG next to it.

Options:
  --out <file>       output MP4. Default <project-dir>/renders/final.mp4
  --quality <q>      draft | looks | high. Default looks (draft is faster for reviews)
  --max-mb <n>       fail if the MP4 is larger than n MB. Default 30
  --frames <n>       frames on the contact sheet, 2-12. Default 6
  --skip-check       skip the browser check (lint still runs)
  --help             show this help

Exit code 0 only when lint has no errors, check passes, the render succeeds and the
file is within the size limit.`;

function fail(message) {
  console.error(`\nrender: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const options = { quality: "looks", "max-mb": "30", frames: "6", skipCheck: false };
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") return { help: true };
    if (arg === "--skip-check") options.skipCheck = true;
    else if (arg.startsWith("--")) {
      if (argv[i + 1] === undefined) fail(`${arg} needs a value`);
      options[arg.slice(2)] = argv[i + 1];
      i += 1;
    } else rest.push(arg);
  }
  if (rest.length !== 1) fail("give exactly one project folder (see --help)");
  return options.help ? options : { ...options, dir: resolve(rest[0]) };
}

// HYPERFRAMES_SKIP_SKILLS=1: this workflow does not use the CLI's own agent-skill installer,
// so the CLI should neither install nor nag about it.
const ENV = { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" };

function run(command, args, { capture = false } = {}) {
  const result = spawnSync(command, args, {
    env: ENV,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) {
    if (result.error.code === "ENOENT") fail(`"${command}" was not found on PATH. ${installHint(command)}`);
    fail(`could not run ${command}: ${result.error.message}`);
  }
  return result;
}

function installHint(command) {
  if (command === "ffmpeg" || command === "ffprobe") {
    return "Install FFmpeg (macOS: brew install ffmpeg; Windows: winget install ffmpeg; Linux: your package manager).";
  }
  if (command === "npx") return "Install Node.js 22 or newer from https://nodejs.org.";
  return "";
}

function hyperframes(args, options) {
  return run("npx", ["--yes", HYPERFRAMES, ...args], options);
}

function checkEnvironment() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 22) fail(`HyperFrames needs Node.js 22 or newer; this is ${process.version}.`);
  run("ffmpeg", ["-version"], { capture: true });
  run("ffprobe", ["-version"], { capture: true });
}

function lint(dir) {
  console.log(`\n== lint (${HYPERFRAMES})`);
  const result = hyperframes(["lint", dir, "--json"], { capture: true });
  const text = result.stdout.slice(result.stdout.indexOf("{"));
  let report;
  try {
    report = JSON.parse(text);
  } catch {
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    fail("could not read the lint report (output above).");
  }
  const byCode = new Map();
  for (const finding of report.findings || []) {
    byCode.set(finding.code, [...(byCode.get(finding.code) || []), finding]);
  }
  for (const [code, findings] of byCode) {
    const first = findings[0];
    const level = first.severity === "error" ? "ERROR" : first.severity === "warning" ? "warn " : "info ";
    const ids = findings.map((finding) => finding.elementId).filter(Boolean);
    const where = ids.length > 0 ? ` [${ids.join(", ")}]` : "";
    console.log(`  ${level} ${code}${where}: ${first.message}`);
    if (first.fixHint) console.log(`        fix: ${first.fixHint}`);
  }
  console.log(`  ${report.errorCount ?? 0} error(s), ${report.warningCount ?? 0} warning(s)`);
  if ((report.errorCount ?? 0) > 0) fail("lint found errors; fix them before rendering.");
}

function probe(file) {
  const result = run(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,codec_name:format=duration,size", "-of", "json", file],
    { capture: true },
  );
  if (result.status !== 0) fail(`ffprobe could not read ${file}: ${result.stderr.trim()}`);
  const data = JSON.parse(result.stdout);
  const stream = data.streams?.[0];
  if (!stream) fail(`${file} has no video stream`);
  const [num, den] = stream.r_frame_rate.split("/").map(Number);
  return {
    codec: stream.codec_name,
    width: stream.width,
    height: stream.height,
    fps: den ? num / den : num,
    duration: Number(data.format.duration),
    mb: Number(data.format.size) / (1024 * 1024),
  };
}

/* Frame 0, the last frame and evenly spaced frames between, so the thumbnail frame is always shown. */
function contactSheet(file, info, frames) {
  const sheet = file.replace(/\.mp4$/i, "") + ".contact.png";
  const last = Math.max(0, Math.round(info.duration * info.fps) - 1);
  const picks = Array.from({ length: frames }, (_, i) => Math.round((last * i) / (frames - 1)));
  const select = picks.map((n) => `eq(n\\,${n})`).join("+");
  const cols = Math.min(frames, 3);
  const rows = Math.ceil(frames / cols);
  const width = info.width >= info.height ? 640 : 360;
  const filter = `select='${select}',scale=${width}:-2,tile=${cols}x${rows}:padding=8:margin=8:color=white`;
  const result = run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", filter, "-fps_mode", "passthrough", "-frames:v", "1", sheet], { capture: true });
  if (result.status !== 0) fail(`could not write the contact sheet: ${result.stderr.trim()}`);
  const times = picks.map((n) => (n / info.fps).toFixed(2)).join(", ");
  return `${sheet} (frames at ${times} s, left to right, top to bottom)`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(HELP);
    return;
  }
  if (!existsSync(join(options.dir, "index.html"))) fail(`${options.dir} has no index.html`);
  if (!QUALITIES.includes(options.quality)) fail(`--quality must be one of ${QUALITIES.join(", ")}`);
  const maxMb = Number(options["max-mb"]);
  const frames = Number(options.frames);
  if (!(maxMb > 0)) fail("--max-mb must be a positive number");
  if (!(frames >= 2 && frames <= 12)) fail("--frames must be between 2 and 12");
  const out = resolve(options.out || join(options.dir, "renders", "final.mp4"));
  mkdirSync(dirname(out), { recursive: true });

  checkEnvironment();
  lint(options.dir);
  if (!options.skipCheck) {
    console.log("\n== check (browser: runtime, layout, motion, contrast)");
    if (hyperframes(["check", options.dir]).status !== 0) fail("check failed; read its report above.");
  }
  console.log(`\n== render (${options.quality}) -> ${out}`);
  const started = Date.now();
  const rendered = hyperframes(["render", options.dir, "--output", out, "--quality", options.quality, "--quiet"]);
  if (rendered.status !== 0 || !existsSync(out)) fail("render failed; read the output above.");
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  const info = probe(out);
  const sheet = contactSheet(out, info, frames);
  console.log("\n== result");
  console.log(`  file      ${out}`);
  console.log(`  video     ${info.codec} ${info.width}x${info.height} @ ${info.fps.toFixed(2)} fps, ${info.duration.toFixed(2)} s`);
  console.log(`  size      ${info.mb.toFixed(2)} MB (limit ${maxMb} MB), rendered in ${seconds} s`);
  console.log(`  contact   ${sheet}`);
  if (info.mb > maxMb) fail(`the MP4 is ${info.mb.toFixed(1)} MB, over the ${maxMb} MB limit. Re-render with --quality draft or shorten it.`);
  if (statSync(out).size === 0) fail("the MP4 is empty.");
}

main();
