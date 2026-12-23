// film.json: the one place that knows the shots, their order and their length.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const STYLES = ["felt", "clay", "paper", "wood"];

/** Every problem in a film.json, in words; an empty list when it is fine. */
export const filmProblems = (film) => {
  const problems = [];
  const whole = (v) => Number.isInteger(v) && v > 0;
  if (!STYLES.includes(film.style)) problems.push(`style is ${JSON.stringify(film.style)}; use ${STYLES.join(", ")}`);
  for (const key of ["width", "height"]) if (!whole(film[key]) || film[key] % 2) problems.push(`${key} must be a whole even number of pixels`);
  if (!whole(film.fps)) problems.push("fps must be a whole number, normally 24");
  if (!whole(film.poses) || film.fps % film.poses) problems.push(`poses (a second) must divide fps: with fps 24 use 12 for stop motion or 24 for smooth movement`);
  if (!Array.isArray(film.shots) || film.shots.length === 0) return [...problems, "shots is empty"];
  const ids = film.shots.map((s) => s.id);
  for (const s of film.shots) {
    if (!/^[a-z][a-z0-9_]*$/.test(s.id ?? "")) problems.push(`shot id ${JSON.stringify(s.id)}: use a letter, then letters, digits and _ (it is also the file name in shots/)`);
    const poses = s.seconds * film.poses;
    if (!(s.seconds > 0) || Math.abs(poses - Math.round(poses)) > 1e-6) problems.push(`shot ${s.id}: ${s.seconds} seconds is not a whole number of poses (steps of ${(1 / film.poses).toFixed(4)} s)`);
  }
  if (new Set(ids).size !== ids.length) problems.push("two shots have the same id");
  if (film.cover && !ids.includes(film.cover.shot)) problems.push(`cover.shot ${JSON.stringify(film.cover.shot)} is not a shot`);
  return problems;
};

/** The shots with the time they start in the film and their number of poses. */
export const timeline = (film) => {
  let start = 0;
  return film.shots.map((s) => {
    const shot = { ...s, start, count: Math.round(s.seconds * film.poses) };
    start = Number((start + s.seconds).toFixed(6));
    return shot;
  });
};

export const filmLength = (film) => film.shots.reduce((sum, s) => sum + s.seconds, 0);

export const readFilm = (dir) => {
  const file = join(dir, "film.json");
  if (!existsSync(file)) throw new Error(`${dir} has no film.json. Start one with: node studio.mjs new <folder>`);
  let film;
  try {
    film = { width: 1080, height: 1920, fps: 24, poses: 12, ...JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    throw new Error(`film.json is not valid JSON: ${error.message}`);
  }
  const problems = filmProblems(film);
  for (const s of film.shots ?? []) if (!existsSync(join(dir, "shots", `${s.id}.py`))) problems.push(`shots/${s.id}.py is missing`);
  if (problems.length > 0) throw new Error(`film.json:\n  - ${problems.join("\n  - ")}`);
  return film;
};

/** The asked-for shots in film order; all of them when none is named. */
export const chooseShots = (film, ids) => {
  const all = timeline(film);
  const unknown = ids.filter((id) => !all.some((s) => s.id === id));
  if (unknown.length > 0) throw new Error(`no shot ${unknown.join(", ")}; this film has ${all.map((s) => s.id).join(", ")}`);
  return ids.length > 0 ? all.filter((s) => ids.includes(s.id)) : all;
};

/** "0.5,1.2" or "2-3.5" (seconds in the shot) → pose numbers. */
export const posesAt = (text, shot, rate) => {
  const pose = (word) => {
    const n = Math.round(Number(word) * rate);
    if (!Number.isFinite(n) || n < 0) throw new Error(`"${word}" is not a time in seconds`);
    return Math.min(shot.count - 1, n);
  };
  return [...new Set(text.split(",").flatMap((part) => {
    const [a, b] = part.split("-");
    return b === undefined ? [pose(a)] : Array.from({ length: Math.max(0, pose(b) - pose(a)) + 1 }, (_, i) => pose(a) + i);
  }))].sort((a, b) => a - b);
};

/** Changes when anything that can change the pictures of this shot changes. */
export const fingerprint = (dir, id, film, look) => {
  const hash = createHash("sha256").update(JSON.stringify([film.style, film.styleChanges ?? null, film.poses, look]));
  const python = (folder) => (existsSync(join(dir, folder)) ? readdirSync(join(dir, folder)).filter((f) => f.endsWith(".py")).sort().map((f) => join(folder, f)) : []);
  for (const file of [...python("."), ...python("kit"), join("shots", `${id}.py`)]) hash.update(file).update(readFileSync(join(dir, file)));
  return hash.digest("hex").slice(0, 16);
};

/**
 * What does not belong in a finished film: things through each other, somebody standing on nothing, and things no hand
 * really holds (short for one pose only is a hand on its way). The rest is advice.
 */
export const faultsIn = (problems = []) => problems.filter((p) => / goes through | hover /.test(p.what) || (/ short of /.test(p.what) && p.end > p.start));

export const ROUNDS = 2;
/**
 * Whether `final` may render a checked shot. While it has faults it is sent back, once for each repair and ROUNDS
 * times at most; after that it is rendered and whoever made it has to name what is left.
 */
export const review = ({ madeFrom, problems, returned = [] }) => {
  const faults = faultsIn(problems);
  if (faults.length === 0) return { go: true, faults, returned: [] };
  const again = returned.at(-1) === madeFrom; // asked again without a repair
  const go = !again && returned.length >= ROUNDS;
  return { go, faults, returned: go || again ? returned : [...returned, madeFrom] };
};
