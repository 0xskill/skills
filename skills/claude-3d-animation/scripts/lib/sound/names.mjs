// The names sound.json may use: music beds, effects and ambiences, with what each is for.
// Shared by the validator, the mixer and `sound.mjs --help`.

/** Music beds made in code. bpm sets the beat grid that cues can snap to. */
export const BEDS = {
  pulse: { bpm: 120, mood: "bright and driving: synth plucks, sub bass, kick and clap; countdowns, lists, launches" },
  marimba: { bpm: 100, mood: "warm and light: marimba, soft bass, shaker; explainers, how-tos, friendly stories" },
  lofi: { bpm: 84, mood: "calm and close: electric piano chords, brushed drums, a little vinyl dust; stories, reflections" },
  tension: { bpm: 96, mood: "low and curious: pulsing bass, ticking hats, a rising pad; reveals, myths, questions" },
};

/** Music section levels, from least to most. */
export const LEVELS = ["off", "intro", "soft", "full"];

/** Short effects. Every one is layered, filtered and shaped from seeded noise and oscillators. */
export const EFFECTS = {
  whoosh: "air moving past: a cut, a card flying in",
  swipe: "a short whoosh for a feed-style swipe between shots",
  wipe: "a long whoosh for a slow wipe across the frame",
  pop: "a small round pop for an item appearing",
  click: "one key or mouse click (use count/until for typing)",
  backspace: "a duller key for deleting",
  enter: "a return key landing",
  riser: "noise and tone rising into a drop; give it `until`",
  hit: "a low boom with a snap: a number slams in, a title lands",
  drop: "a deep sub boom for the moment the beat comes in",
  ding: "a bright bell: a correct answer, a done state",
  shutter: "a camera shutter: a freeze frame",
  tick: "a tiny digital tick: counters, clocks",
  spray: "a burst of water or particles",
  snap: "a tight clip snap: a clip clicking into place",
  rewind: "a tape rewind: going back in time",
  land: "a chord stab and cymbal in the music's key: the last card lands",
};

/** Room and scene sounds that run for a stretch (from/to), for J-cuts and L-cuts. */
export const AMBIENCES = {
  room: "quiet indoor air",
  rain: "steady rain",
  wind: "outdoor wind",
  rumble: "a low engine or train rumble",
};
