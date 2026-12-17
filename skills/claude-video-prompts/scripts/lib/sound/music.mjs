// Music beds made in code. Each bed plays chords on a beat grid and grows by section level
// (intro → soft → full); quiet stretches cut it dead, with no tails ringing into the stillness.
import { SR, bus, decode, hz, samples } from "./audio.mjs";
import { bass, bell, brush, clap, dust, epiano, hat, kick, marimba, pad, pluck, shaker } from "./instruments.mjs";
import { BEDS, LEVELS } from "./names.mjs";

const rank = (level) => LEVELS.indexOf(level);
const at = (level, min) => rank(level) >= rank(min);

/** One bar = 16 steps. Each bed: chords (MIDI), root (for effects in key) and what plays on a step. */
const BED_PARTS = {
  pulse: {
    root: 57,
    chords: [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]],
    step({ add, t, step, chord, level, bar, beat }) {
      if (step === 0) add(t, pad(chord.map(hz), beat * 4, at(level, "soft") ? 1700 : 900), 0.16);
      if (step % 2 === 0) add(t, pluck(hz(chord[[0, 1, 2, 1][(step / 2) % 4]] + 12), 0.5, bar * 16 + step, at(level, "full") ? 0.7 : 0.35), 0.26, step % 4 ? 0.3 : -0.3);
      if (at(level, "soft") && step % 2 === 0) add(t, bass(hz(chord[0] - 24), beat / 2), step % 4 ? 0.42 : 0.3);
      if (at(level, "soft") && step % 4 === 2) add(t, hat(step + bar * 16), 0.1, 0.2);
      if (at(level, "full")) {
        if (step % 4 === 0) add(t, kick(), 0.85);
        if (step === 4 || step === 12) add(t, clap(bar * 4 + step), 0.38, -0.1);
        if (step % 2 === 1) add(t, hat(bar * 16 + step + 500), 0.045, -0.25);
      }
    },
  },
  marimba: {
    root: 60,
    chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    step({ add, t, step, chord, level, bar, beat }) {
      if (step === 0) add(t, pad(chord.map(hz), beat * 4, 1100), 0.05);
      if (step % 2 === 0) add(t, marimba(hz(chord[[0, 2, 1, 2][(step / 2) % 4]] + 12), 0.6, bar * 16 + step), step % 4 ? 0.17 : 0.26, step % 4 ? 0.25 : -0.25);
      if (at(level, "soft") && (step === 0 || step === 8)) add(t, bass(hz(chord[0] - 12), beat * 1.6), 0.5);
      if (at(level, "soft") && step % 4 === 2) add(t, shaker(bar * 16 + step), 0.07, 0.5);
      if (at(level, "full")) {
        if (step === 0 || step === 8) add(t, kick(0.3), 0.45);
        if (step === 4 || step === 12) add(t, brush(bar * 4 + step), 0.2);
      }
    },
  },
  lofi: {
    root: 62,
    chords: [[62, 65, 69, 72], [59, 62, 65, 67], [60, 64, 67, 71], [57, 60, 64, 67]],
    swing: 0.33,
    step({ add, t, step, chord, level, bar, beat }) {
      if (step === 0 || step === 6) chord.forEach((m, k) => add(t + k * 0.012, epiano(hz(m), beat * (step ? 2 : 3)), step ? 0.07 : 0.11, (k - 1.5) * 0.2));
      if (at(level, "soft") && (step === 0 || step === 10)) add(t, bass(hz(chord[0] - 24), beat * 1.2), 0.55);
      if (at(level, "full")) {
        if (step === 0 || step === 7 || step === 10) add(t, kick(0.2), step ? 0.45 : 0.6);
        if (step === 4 || step === 12) add(t, brush(bar * 4 + step), 0.32);
        if (step % 2 === 0) add(t, hat(bar * 16 + step), 0.035, 0.3);
      }
    },
    texture: (seconds) => dust(seconds, 41),
  },
  tension: {
    root: 52,
    chords: [[52, 55, 59], [53, 57, 60], [52, 55, 59], [50, 54, 57]],
    step({ add, t, step, chord, level, bar, beat }) {
      if (step === 0 && bar % 2 === 0) add(t, pad(chord.map(hz), beat * 8, 700 + 500 * (bar % 4)), 0.12);
      add(t, hat(bar * 16 + step), step % 4 === 0 ? 0.05 : 0.025, 0.35);
      if (at(level, "soft")) add(t, bass(hz(chord[0] - 12), beat / 4), step % 4 === 0 ? 0.32 : 0.18);
      if (at(level, "full")) {
        if (step === 0 || step === 8 || step === 11) add(t, kick(0.6), 0.7);
        if (step === 12) add(t, clap(bar), 0.25);
        if (step === 0 && bar % 4 === 3) add(t, bell(hz(chord[2] + 12), 1.2), 0.05, 0.4);
      }
    },
  },
};

/** The bed's tonic as MIDI, so effects like "land" play in key. */
export const bedRoot = (name) => BED_PARTS[name]?.root ?? 57;

const levelAt = (sections, t) => sections.reduce((level, s) => (s.at <= t + 1e-6 ? s.level : level), "off");

/** Zero the bus inside quiet stretches, with 8 ms ramps so the cut does not click. */
export const silence = (channels, quiet) => {
  const ramp = Math.round(0.008 * SR);
  for (const q of quiet) {
    const a = Math.round(q.from * SR);
    const b = Math.round(q.to * SR);
    for (const ch of channels)
      for (let i = Math.max(0, a - ramp); i < Math.min(ch.length, b + ramp); i += 1) {
        const g = i < a ? (a - i) / ramp : i >= b ? (i - b) / ramp : 0;
        ch[i] *= g;
      }
  }
};

/** Render the plan's music (a bed by name, or the user's file) as stereo channels. */
export const renderMusic = (music, { length, quiet, projectDir }) => {
  const out = bus(length);
  const sections = music.sections ?? [{ at: 0, level: "full" }];
  if (music.file) {
    const [l, r] = decode(`${projectDir}/${music.file}`, 2);
    const start = Math.round((music.start ?? 0) * SR);
    for (let i = 0; i < l.length && start + i < out.length; i += 1) {
      const level = levelAt(sections, (start + i) / SR);
      const g = { off: 0, intro: 0.5, soft: 0.7, full: 1 }[level];
      out.l[start + i] += l[i] * g;
      out.r[start + i] += r[i] * g;
    }
  } else {
    const parts = BED_PARTS[music.bed];
    if (!parts) throw new Error(`unknown music bed "${music.bed}" (beds: ${Object.keys(BEDS).join(", ")})`);
    const beat = 60 / music.beat.bpm;
    const step16 = beat / 4;
    for (let k = 0; ; k += 1) {
      const swingShift = parts.swing && k % 2 === 1 ? parts.swing * step16 : 0;
      const t = music.beat.start + k * step16 + swingShift;
      if (t >= length - 0.05) break;
      const level = levelAt(sections, t);
      const inQuiet = quiet.some((q) => !q.keep.includes("music") && t >= q.from - 0.02 && t < q.to);
      if (rank(level) <= 0 || inQuiet) continue;
      const bar = Math.floor(k / 16);
      parts.step({ add: out.add, t, step: k % 16, bar, beat, level, chord: parts.chords[bar % parts.chords.length] });
    }
    if (parts.texture) {
      const tex = parts.texture(length);
      for (let i = 0; i < tex.length; i += 1) {
        const on = rank(levelAt(sections, i / SR)) > 0 ? 0.12 : 0;
        out.l[i] += tex[i] * on;
        out.r[i] += tex[(i + 997) % tex.length] * on;
      }
    }
  }
  silence([out.l, out.r], quiet.filter((q) => !q.keep.includes("music")));
  const tail = samples(0.12);
  for (let i = 0; i < tail; i += 1) {
    out.l[out.length - 1 - i] *= i / tail;
    out.r[out.length - 1 - i] *= i / tail;
  }
  return [out.l, out.r];
};

