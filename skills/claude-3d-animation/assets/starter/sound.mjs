// Music and sounds. start(shot, seconds) turns a moment in a shot into a moment in the film.
// Voices, drums, foley and ambience are listed by: node studio.mjs --help
export default ({ start, end, every }) => ({
  music: {
    bpm: 112,
    levels: { s1: { rest: 1, flute: 0 }, s2: 1 },
    parts: [
      { voice: "marimba", chords: "F | F | Dm | C | F | Bb | F | F", pattern: "0 2 1 2", octave: 1, gain: 0.16 },
      { voice: "pluck", chords: "F | F | Dm | C | F | Bb | F | F", pattern: "0 . 2 .", octave: -1, gain: 0.2 },
      { voice: "celesta", notes: "C6 . A5 . | F5 . . . | A5 . F5 . | G5 - . . | C6 . F6 . | D6 . F6 . | A6 - - . | F6 - - -", gain: 0.2 },
      { voice: "strings", chords: "F | Bb | F | F", from: start("s2", 0.1), gain: 0.05 },
    ],
  },
  cues: [
    ...every(start("s1", 0.05), start("s1", 1.75), 0.583).map((at, i) => ({ sound: "step-grass", at, pan: -0.2 + 0.1 * i })),
    { sound: "creak", at: start("s1", 2.0), seconds: 0.35, gain: 0.5 },
    { sound: "pour", at: start("s1", 2.55), seconds: 1.7, gain: 1.2, pan: 0.2 },
    { sound: "hum", at: start("s1", 2.75), note: 66, gain: 0.8, pan: 0.4 },
    { sound: "creak", at: start("s2", 0.4), seconds: 0.8, gain: 0.6 },
    { sound: "boing", at: start("s2", 1.25) },
    { sound: "sparkle", at: start("s2", 1.45), note: 77 },
    { sound: "step-grass", at: start("s2", 1.95) },
    { sound: "hum", at: start("s2", 2.2), note: 72 },
    { sound: "hum", at: start("s2", 2.5), note: 74 },
  ],
  ambience: [{ sound: "wind", from: 0, to: end("s2"), gain: 0.5 }],
});
