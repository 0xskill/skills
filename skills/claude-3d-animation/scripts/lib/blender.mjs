// Finds Blender on macOS, Windows and Linux and runs one job at a time inside it: two renders at once
// are slower than one after the other, and can fill the graphics memory.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export const MIN_VERSION = [5, 0];

const inFolder = (folder, pattern, file) =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((name) => pattern.test(name))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
        .map((name) => join(folder, name, file))
    : [];

/** Every place Blender is normally installed on this system, best first. */
export const places = (platform = process.platform, env = process.env, home = homedir()) => {
  if (platform === "darwin") return ["/Applications/Blender.app/Contents/MacOS/Blender", join(home, "Applications/Blender.app/Contents/MacOS/Blender"), "blender"];
  if (platform === "win32") {
    const folders = [env.ProgramFiles, env["ProgramFiles(x86)"], "C:\\Program Files"].filter(Boolean);
    return [...new Set(folders)].flatMap((f) => inFolder(join(f, "Blender Foundation"), /^Blender \d/i, "blender.exe")).concat("blender.exe");
  }
  return ["blender", "/snap/bin/blender", "/usr/local/bin/blender", ...inFolder("/opt", /^blender/i, "blender"), ...inFolder(home, /^blender-\d/i, "blender")];
};

const versionOf = (command) => {
  const result = spawnSync(command, ["--version"], { encoding: "utf8", timeout: 60_000 });
  const [, major, minor, patch] = /Blender (\d+)\.(\d+)(?:\.(\d+))?/.exec(result.stdout ?? "") ?? [];
  return major ? { command, version: [Number(major), Number(minor), Number(patch ?? 0)] } : null;
};

/** The Blender to use: BLENDER in the environment first, then the usual places. */
export const findBlender = () => {
  const wanted = process.env.BLENDER ? [process.env.BLENDER] : places();
  const found = wanted.filter((p) => !/[\\/]/.test(p) || existsSync(p)).map(versionOf).find(Boolean);
  if (!found) {
    throw new Error(
      process.env.BLENDER
        ? `BLENDER is set to ${process.env.BLENDER}, but that does not start`
        : `Blender was not found. Install it free from https://www.blender.org/download/ (or: brew install --cask blender, winget install BlenderFoundation.Blender, snap install blender --classic), or set BLENDER to its program file. Looked in:\n  ${wanted.join("\n  ")}`,
    );
  }
  const [major, minor] = found.version;
  if (major < MIN_VERSION[0] || (major === MIN_VERSION[0] && minor < MIN_VERSION[1])) throw new Error(`Blender ${found.version.join(".")} is too old; this needs ${MIN_VERSION.join(".")} or newer (${found.command})`);
  return found;
};

const isRunning = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM"; // somebody else's process, but alive
  }
};

/** Wait until no other studio on this computer renders, then hold the place until the returned function is called. */
export const takeTurn = async ({ file = join(tmpdir(), "claude-3d-animation.lock"), pause = 2000, tell = console.log } = {}) => {
  let told = false;
  for (;;) {
    try {
      writeFileSync(file, String(process.pid), { flag: "wx" });
      return () => rmSync(file, { force: true });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    const holder = existsSync(file) ? Number(readFileSync(file, "utf8")) : 0;
    if (holder > 0 && !isRunning(holder)) rmSync(file, { force: true }); // it was stopped before it could tidy up
    else {
      if (!told) tell(`Another film is rendering on this computer (process ${holder}); this one starts when that is done`);
      told = true;
      await sleep(pause);
    }
  }
};

/** Run one job; onLine gets every message of kit/run.py. Rejects with Blender's own error text. */
export const runJob = async (kit, job, options) => {
  const done = await takeTurn();
  try {
    await inBlender(kit, job, options);
  } finally {
    done();
  }
};

const inBlender = (kit, job, { onLine = () => {}, log } = {}) =>
  new Promise((done, fail) => {
    const { command } = findBlender();
    const child = spawn(command, ["-b", "--factory-startup", "--python-exit-code", "1", "-P", join(kit, "run.py"), "--", JSON.stringify(job)], { stdio: ["ignore", "pipe", "pipe"] });
    const text = [];
    let rest = "";
    const read = (chunk) => {
      rest += chunk;
      const lines = rest.split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) {
        if (line.startsWith("@@")) onLine(JSON.parse(line.slice(2)));
        else if (line.trim()) text.push(line);
      }
    };
    child.stdout.setEncoding("utf8").on("data", read);
    child.stderr.setEncoding("utf8").on("data", read);
    const stop = () => child.kill();
    process.once("SIGINT", stop).once("SIGTERM", stop);
    child.on("error", fail);
    child.on("close", (code) => {
      process.off("SIGINT", stop).off("SIGTERM", stop);
      if (log) writeFileSync(log, `${text.join("\n")}\n`);
      if (code === 0) return done();
      const from = text.findLastIndex((line) => line.startsWith("Traceback"));
      fail(new Error(`Blender stopped (exit ${code}):\n${text.slice(from < 0 ? -12 : from).slice(0, 30).join("\n")}`));
    });
  });
