// Pictures and the finished file, through FFmpeg.
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loudness, run } from "./sound/audio.mjs";

const ffmpeg = (...args) => run("ffmpeg", ["-v", "error", "-y", ...args]);
export const framesIn = (dir) => readdirSync(dir).filter((f) => /^\d{4}\.png$/.test(f)).sort().map((f) => join(dir, f));

/** A list file for FFmpeg's concat reader; every picture stays up for `seconds`. */
const writeList = (file, frames, seconds) => {
  const line = (f) => `file '${resolve(f).replaceAll("\\", "/").replaceAll("'", "'\\''")}'\nduration ${seconds.toFixed(7)}\n`;
  writeFileSync(file, frames.map(line).join("") + line(frames.at(-1)).split("\n")[0] + "\n");
};

/** Some pictures side by side, left to right and top to bottom. */
export const tile = (frames, out, { columns = 6, width = 1800 } = {}) => {
  const across = Math.min(columns, frames.length);
  const list = `${out}.txt`;
  writeList(list, frames, 1);
  ffmpeg("-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=${2 * Math.floor(width / across / 2)}:-2:flags=lanczos,tile=${across}x${Math.ceil(frames.length / across)}:padding=6:margin=6:color=white`, "-frames:v", "1", "-q:v", "3", out);
  rmSync(list);
};

/** Shots cut together, each pose held, the mark in a corner, sound at -14 LUFS. */
export const cutFilm = (frames, { out, width, height, fps, poses, sound, mark, crf = 16 }) => {
  const list = `${out}.txt`;
  writeList(list, frames, 1 / poses);
  const seconds = frames.length / poses;
  const inputs = ["-f", "concat", "-safe", "0", "-i", list, ...(sound ? ["-i", sound] : []), ...(mark ? ["-i", mark] : [])];
  const hd = "out_color_matrix=bt709:out_range=tv"; // the matrix players expect, or reds and greens shift
  const base = `[0:v]fps=${fps},scale=${width}:${height}:flags=lanczos:${hd},format=yuv420p`;
  const short = Math.min(width, height);
  const graph = mark
    ? `${base}[v];[${sound ? 2 : 1}:v]scale=${Math.round(short * 0.07)}:-1:flags=lanczos:${hd},format=yuva420p[m];[v][m]overlay=${Math.round(short * 0.04)}:${Math.round(short * 0.048)},format=yuv420p[o]`
    : `${base}[o]`;
  ffmpeg(...inputs, "-filter_complex", graph, "-map", "[o]", ...(sound ? ["-map", "1:a", "-c:a", "aac", "-b:a", "192k"] : []), "-t", String(seconds), "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out);
  rmSync(list);
};

/** A copy that stays under `megabytes`, in two passes. */
export const shrink = (file, out, megabytes) => {
  const { seconds } = facts(file);
  const kbps = Math.min(6000, Math.floor((megabytes * 8000 * 0.95) / seconds - 130));
  const log = `${out}.pass`;
  const video = ["-i", file, "-c:v", "libx264", "-preset", "slower", "-b:v", `${kbps}k`, "-maxrate", `${kbps * 2}k`, "-bufsize", `${kbps * 3}k`, "-passlogfile", log];
  ffmpeg(...video, "-pass", "1", "-an", "-f", "null", process.platform === "win32" ? "NUL" : "/dev/null");
  ffmpeg(...video, "-pass", "2", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out);
  for (const end of ["-0.log", "-0.log.mbtree"]) rmSync(log + end, { force: true });
};

/** 24 moments of a film in one picture. */
export const contactSheet = (file, out, { count = 24, columns = 8 } = {}) => {
  const { seconds, width, height } = facts(file);
  const across = width > height ? 6 : columns;
  ffmpeg("-i", file, "-vf", `fps=${count}/${seconds.toFixed(3)},scale=300:-2,tile=${across}x${Math.ceil(count / across)}:padding=4:color=white`, "-frames:v", "1", "-q:v", "3", out);
};

/** Raw mix → 48 kHz WAV at -14 LUFS with peaks under -1.5 dBTP. */
export const master = (raw, out) => {
  const target = "loudnorm=I=-14:TP=-2:LRA=11";
  const { stderr } = run("ffmpeg", ["-hide_banner", "-nostats", "-i", raw, "-af", `${target}:print_format=json`, "-f", "null", "-"]);
  const text = String(stderr);
  const m = JSON.parse(text.slice(text.lastIndexOf("{"), text.lastIndexOf("}") + 1));
  ffmpeg("-i", raw, "-af", `${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`, "-c:a", "pcm_s16le", out);
};

export const facts = (file) => {
  const { stdout } = run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height,avg_frame_rate:format=duration", "-of", "json", file]);
  const { streams, format } = JSON.parse(String(stdout));
  const video = streams.find((s) => s.codec_type === "video");
  const [a, b] = video.avg_frame_rate.split("/").map(Number);
  return { width: video.width, height: video.height, fps: a / b, seconds: Number(format.duration), sound: streams.some((s) => s.codec_type === "audio"), megabytes: statSync(file).size / 1e6 };
};

export const describe = (file) => {
  const f = facts(file);
  const loud = f.sound ? loudness(file) : null;
  return `${file}\n  ${f.width}x${f.height}, ${f.fps} fps, ${f.seconds.toFixed(2)} s, ${f.megabytes.toFixed(1)} MB${loud ? `, ${loud.lufs} LUFS, true peak ${loud.truePeak} dBTP` : ", no sound"}`;
};
