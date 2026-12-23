// The sounds of a small world: steps, things that fall, creak, tick and burn. Each maker returns
// { sound, gain }; the same seed always gives the same sound, another seed a slightly different one.
import { SR, band, decay, highpass, hz, lowpass, mul, noise, normalize, rng, scale, signal, sum } from "./sound/audio.mjs";
import { bell, marimba, pluck } from "./sound/instruments.mjs";

const TAU = 2 * Math.PI;
const vary = (seed, spread) => 1 + spread * rng(seed * 7 + 3)();

/** A tone whose pitch follows f(t), with an envelope. */
const sing = (seconds, f, shape, harmonics = [[2, 0.3]]) => {
  let phase = 0;
  return signal(seconds, (t) => {
    phase += (TAU * f(t)) / SR;
    return (Math.sin(phase) + harmonics.reduce((v, [n, a]) => v + a * Math.sin(phase * n), 0)) * shape(t);
  });
};
const hump = (seconds, power = 1) => (t) => Math.sin(Math.PI * Math.min(1, t / seconds)) ** power;
const thud = (from, to, seconds, tau) => sing(seconds, (t) => to + (from - to) * Math.exp(-t * 18), (t) => Math.min(1, t * 400) * Math.exp(-t / tau), []);
const grains = (seconds, seed, lo, hi, share) => {
  const pick = rng(seed + 50);
  return mul(band(noise(seconds, seed), lo, hi), signal(seconds, () => (Math.abs(pick()) < share ? 1 : 0)));
};

const step = (s, { lo, hi, share, low, body }) => {
  const seconds = 0.17 * vary(s, 0.15);
  const top = mul(lowpass(grains(seconds, s, lo, hi, share), hi), signal(seconds, hump(seconds, 0.7)));
  return normalize(sum(normalize(top), scale(thud(low * vary(s, 0.12), low * 0.5, 0.12, 0.035), body)));
};

export const FOLEY = {
  "step-snow": ["a foot pressing into snow", (s) => ({ sound: step(s, { lo: 900, hi: 7000, share: 0.4, low: 120, body: 0.25 }), gain: 0.35 })],
  "step-wood": ["a shoe on boards", (s) => ({ sound: normalize(sum(thud(190 * vary(s, 0.1), 90, 0.14, 0.03), scale(mul(band(noise(0.05, s), 900, 3600), decay(0.05, 0.0006, 0.008)), 0.5))), gain: 0.4 })],
  "step-stone": ["a shoe on stone or tiles", (s) => ({ sound: normalize(sum(scale(thud(150 * vary(s, 0.1), 90, 0.08, 0.018), 0.6), mul(band(noise(0.06, s), 1500, 6500), decay(0.06, 0.0005, 0.009)))), gain: 0.32 })],
  "step-grass": ["a foot in grass or leaves", (s) => ({ sound: step(s, { lo: 1800, hi: 9500, share: 0.55, low: 95, body: 0.18 }), gain: 0.28 })],
  "step-soft": ["a paw, a slipper, a clay foot", (s) => ({ sound: normalize(sum(thud(130 * vary(s, 0.15), 70, 0.12, 0.03), scale(mul(band(noise(0.08, s), 300, 1500), decay(0.08, 0.002, 0.015)), 0.35))), gain: 0.3 })],
  thump: ["something heavy lands", (s) => ({ sound: normalize(sum(thud(110 * vary(s, 0.1), 38, 0.9, 0.2), scale(mul(band(noise(0.5, s), 300, 4000), decay(0.5, 0.001, 0.09)), 0.45))), gain: 0.85 })],
  tap: ["a small thing put down on wood", (s) => ({ sound: normalize(sum(thud(620 * vary(s, 0.2), 420, 0.09, 0.016), scale(mul(band(noise(0.04, s), 1500, 6000), decay(0.04, 0.0004, 0.006)), 0.5))), gain: 0.3 })],
  knock: ["knuckles on a door, once", (s) => ({ sound: normalize(sum(thud(260 * vary(s, 0.08), 170, 0.16, 0.035), scale(thud(840, 600, 0.05, 0.01), 0.35))), gain: 0.5 })],
  crunch: ["a bite, a twig, a crust", (s) => ({ sound: normalize(mul(grains(0.14, s, 900, 8000, 0.45), signal(0.14, hump(0.14, 0.6)))), gain: 0.4 })],
  creak: ["wood under strain: a door, a branch, a rope", (s, { seconds = 0.8 } = {}) => {
    let phase = 0;
    const start = 90 * vary(s, 0.2);
    const raw = signal(seconds, (t) => {
      phase = (phase + (start * (1 + 1.8 * (t / seconds)) * (1 + 0.05 * Math.sin(TAU * 5.3 * t) + 0.04 * Math.sin(TAU * 8.7 * t))) / SR) % 1;
      return Math.exp(-phase * 9);
    });
    return { sound: normalize(mul(band(highpass(raw, 200), 260, 3200), signal(seconds, hump(seconds, 0.7)))), gain: 0.35 };
  }],
  rustle: ["cloth, paper, a coat, wrapping", (s, { seconds = 0.3 } = {}) => ({ sound: normalize(mul(grains(seconds, s, 1500, 7500, 0.6), signal(seconds, (t) => hump(seconds)(t) * (0.6 + 0.4 * Math.sin(TAU * 11 * t + s))))), gain: 0.2 })],
  tick: ["one tick of a clock", (s) => ({ sound: normalize(sum(mul(band(noise(0.03, s), 2500, 8000), decay(0.03, 0.0003, 0.003)), scale(thud(2100, 1700, 0.03, 0.006), 0.6))), gain: 0.16 })],
  tock: ["the lower answer to tick", (s) => ({ sound: normalize(sum(mul(band(noise(0.04, s), 1200, 4500), decay(0.04, 0.0003, 0.004)), scale(thud(1150, 900, 0.05, 0.01), 0.7))), gain: 0.18 })],
  ratchet: ["cogs or a key winding", (s, { seconds = 0.6 } = {}) => {
    const one = FOLEY.tick[1](s).sound;
    const out = new Float32Array(Math.round(seconds * SR) + one.length);
    for (let k = 0; k * 0.052 < seconds; k += 1) for (let i = 0; i < one.length; i += 1) out[Math.round(k * 0.052 * SR) + i] += one[i] * (0.7 + 0.3 * ((k * 7) % 3));
    return { sound: normalize(out), gain: 0.2 };
  }],
  "big-bell": ["a tower bell; note sets its pitch (MIDI, 48 is deep)", (s, { note = 55 } = {}) => {
    const f = hz(note);
    const parts = [[0.5, 0.35, 2.6], [1, 1, 2.2], [1.19, 0.35, 1.7], [1.5, 0.2, 1.4], [2, 0.6, 1.3], [2.74, 0.3, 0.8], [3.76, 0.2, 0.5], [5.1, 0.12, 0.3]];
    const strike = scale(mul(band(noise(0.05, s), 800, 4000), decay(0.05, 0.0005, 0.01)), 0.3);
    return { sound: normalize(sum(signal(5, (t) => Math.min(1, t * 500) * Math.min(1, (5 - t) * 2) * parts.reduce((v, [r, a, tau]) => v + a * Math.sin(TAU * f * r * t) * Math.exp(-t / tau), 0)), strike)), gain: 0.6 };
  }],
  "small-bell": ["a shop bell, a bicycle bell, a collar", (s) => ({ sound: normalize(sum(bell(hz(91 + (s % 3)), 0.9), scale(bell(hz(96), 0.7), 0.5))), gain: 0.2 })],
  sparkle: ["magic: a run of small bells upwards; note sets the start", (s, { note = 72, seconds = 0.9 } = {}) => {
    const scaleUp = [0, 4, 7, 9, 12, 16, 19, 21, 24, 28];
    const out = new Float32Array(Math.round((seconds + 1.4) * SR));
    scaleUp.forEach((n, k) => {
      const at = Math.round((k / scaleUp.length) * seconds * SR);
      bell(hz(note + n), 1.2).forEach((v, i) => { if (at + i < out.length) out[at + i] += v * 0.93 ** k; });
    });
    return { sound: normalize(out), gain: 0.28 };
  }],
  lamp: ["a light comes on: click and warm note", (s, { note = 76 } = {}) => ({ sound: normalize(sum(scale(FOLEY.tick[1](s).sound, 0.7), scale(marimba(hz(note), 0.9), 0.6), scale(bell(hz(note + 12), 1.0), 0.3))), gain: 0.26 })],
  boing: ["a spring, a hop, a tail", (s) => ({ sound: normalize(sing(0.3, (t) => (300 + 1000 * t) * vary(s, 0.15) * (1 + 0.05 * Math.sin(TAU * 17 * t)), (t) => Math.min(1, t * 200) * Math.exp(-t / 0.12), [])), gain: 0.16 })],
  squeak: ["a mouse, a toy, a hinge", (s) => ({ sound: normalize(sing(0.13, (t) => 1500 * vary(s, 0.12) * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.13)))
    , hump(0.13, 0.8), [[2, 0.25], [3, 0.12]])), gain: 0.12 })],
  hum: ["a character says something without words; note sets the voice", (s, { note = 62, seconds = 0.28 } = {}) => {
    const f = hz(note) * vary(s, 0.05);
    const raw = sing(seconds, (t) => f * (1 + 0.12 * Math.sin((Math.PI * t) / seconds + (s % 3))), hump(seconds, 0.6), [[2, 0.6], [3, 0.4], [4, 0.25], [5, 0.15]]);
    return { sound: normalize(sum(band(raw, 350, 900), scale(band(raw, 1100, 2300), 0.4))), gain: 0.22 };
  }],
  woof: ["a small dog, once", (s) => {
    const raw = sing(0.13, (t) => 430 * vary(s, 0.12) * (1.25 - 2.4 * t), hump(0.13, 0.55), [[2, 0.5], [3, 0.5], [4, 0.3], [5, 0.3]]);
    return { sound: normalize(sum(band(raw, 380, 1100), scale(band(sum(raw, scale(noise(0.13, s), 0.3)), 1500, 2600), 0.4))), gain: 0.25 };
  }],
  drip: ["a drop of water", (s) => ({ sound: normalize(sing(0.09, (t) => 700 * vary(s, 0.3) * (1 + 9 * t), (t) => Math.min(1, t * 600) * Math.exp(-t / 0.022), [])), gain: 0.18 })],
  pour: ["water running", (s, { seconds = 1.2 } = {}) => ({ sound: normalize(mul(sum(band(noise(seconds, s), 500, 2600), scale(band(noise(seconds, s + 1), 3000, 9000), 0.4)), signal(seconds, (t) => Math.min(1, t * 8, (seconds - t) * 5) * (0.7 + 0.3 * Math.sin(TAU * 7.3 * t) * Math.sin(TAU * 3.1 * t))))), gain: 0.16 })],
  steam: ["a kettle, an engine, a hiss", (s, { seconds = 1 } = {}) => ({ sound: normalize(mul(highpass(noise(seconds, s), 2500), signal(seconds, (t) => Math.min(1, t * 12) * Math.min(1, (seconds - t) * 3)))), gain: 0.14 })],
  fire: ["a fireplace or a torch", (s, { seconds = 4 } = {}) => {
    const pick = rng(s + 9);
    const out = scale(lowpass(noise(seconds, s), 380), 0.35);
    for (let k = 0; k < seconds * 15; k += 1) {
      const at = Math.floor(Math.abs(pick()) * (out.length - 600));
      const pop = 0.2 + Math.abs(pick());
      for (let i = 0; i < 500; i += 1) out[at + i] += pick() * pop * Math.exp(-i / 55);
    }
    return { sound: normalize(mul(out, signal(seconds, (t) => Math.min(1, t * 4, (seconds - t) * 4)))), gain: 0.16 };
  }],
  rocket: ["an engine burning, from low to lower", (s, { seconds = 1.6 } = {}) => ({ sound: normalize(mul(sum(lowpass(noise(seconds, s), 260), scale(band(noise(seconds, s + 2), 300, 1800), 0.35)), signal(seconds, (t) => Math.min(1, t * 6) * (1 - 0.6 * (t / seconds)) * Math.min(1, (seconds - t) * 4)))), gain: 0.5 })],
  firework: ["whistle, bang, crackle; the bang comes 0.7 s in", (s) => {
    const rise = scale(sing(0.7, (t) => 700 + 1500 * t, hump(0.7, 0.5), []), 0.12);
    const bang = sum(thud(95, 36, 0.8, 0.16), scale(mul(band(noise(0.8, s), 200, 3500), decay(0.8, 0.001, 0.12)), 0.7), scale(mul(grains(0.8, s + 4, 2500, 9000, 0.03), signal(0.8, (t) => Math.min(1, t * 6) * Math.exp(-t / 0.35))), 1.6));
    const out = new Float32Array(Math.round(1.5 * SR));
    rise.forEach((v, i) => { out[i] += v; });
    bang.forEach((v, i) => { out[Math.round(0.7 * SR) + i] += v; });
    return { sound: normalize(out), gain: 0.5 };
  }],
  plink: ["one plucked string, for a small surprise", (s, { note = 84 } = {}) => ({ sound: normalize(pluck(hz(note), 0.6, s, 0.7)), gain: 0.2 })],
};
