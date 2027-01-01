import { rect } from "./art.mjs";
import { mix } from "./colors.mjs";

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const stroke = (d, color, width) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const rotate = (angle, body) => `<g transform="rotate(${angle} 120 120)">${body}</g>`;

// Each motif has its own 240 × 240 canvas, independent of the surrounding typography.
export const motifs = {
  tiles: (bg, fg, pop, mid) =>
    repeat(9, (i) => {
      const cell = [
        circle(36, 36, 36, fg) + circle(36, 36, 16, bg),
        path("M0 0A72 72 0 0 1 72 72H0Z", pop),
        repeat(3, (j) => rect(26 * j, 0, 18, 72, mid)),
        path("M0 36Q32 32 36 0Q40 32 72 36Q40 40 36 72Q32 40 0 36Z", pop),
        rect(0, 0, 72, 72, mid) + circle(36, 36, 19, fg),
        repeat(3, (j) => {
          const r = 13 + j * 23;
          return stroke(`M0 ${72 - r}A${r} ${r} 0 0 1 ${r} 72`, pop, 11);
        }),
      ][[5, 0, 1, 4, 3, 2, 1, 2, 0][i]];
      return `<g transform="translate(${4 + (i % 3) * 80} ${4 + Math.floor(i / 3) * 80})">${cell}</g>`;
    }),
  waves: (bg, fg, pop, mid) =>
    circle(142, 95, 82, pop) +
    rect(0, 110, 240, 130, bg) +
    repeat(
      5,
      (i) =>
        `<g transform="translate(0 ${i * 23})">` +
        stroke("M10 108 Q38 80 65 108 T120 108 T175 108 T230 108", [fg, bg, mid, pop, fg][i], 14) +
        "</g>",
    ),
  steps: (bg, fg, pop, mid) =>
    circle(51, 48, 36, pop) +
    repeat(5, (i) =>
      path(`M${8 + i * 46} 230 v-${56 + i * 31} l40 -26 V230Z`, [mid, fg, pop, mid, fg][i]),
    ),
  buds: (bg, fg, pop, mid) =>
    stroke("M120 228V100", fg, 8) +
    repeat(3, (i) => {
      const y = 225 - i * 61;
      return (
        path(`M110 ${y} q-85 0 -97 -75 q85 0 97 75`, [mid, pop, fg][i]) +
        path(`M130 ${y} q85 0 97 -75 q-85 0 -97 75`, [fg, mid, pop][i])
      );
    }) +
    circle(120, 36, 28, pop),
  orbits: (bg, fg, pop, mid) =>
    repeat(3, (i) =>
      rotate(
        i * 60,
        `<ellipse cx="120" cy="120" rx="116" ry="49" stroke="${[mid, fg, pop][i]}" stroke-width="7" fill="none"/>`,
      ),
    ) +
    circle(120, 120, 29, pop) +
    circle(26, 92, 13, fg),
  weave: (bg, fg, pop, mid) =>
    repeat(4, (i) => rect(21 + i * 53, 6, 40, 228, [pop, mid][i % 2], 20)) +
    repeat(
      4,
      (i) =>
        rect(6, 21 + i * 53, 228, 40, fg, 20) +
        repeat(2, (j) => rect(21 + (j * 2 + (i % 2)) * 53, 17 + i * 53, 40, 48, [pop, mid][i % 2])),
    ),
  rings: (bg, fg, pop, mid) =>
    repeat(7, (i) => circle(120, 120, 117 - i * 17, [fg, bg, mid, bg, pop, bg, pop][i])) +
    path("M120 120L240 0H120Z", bg) +
    circle(169, 52, 22, fg),
  folds: (bg, fg, pop, mid) =>
    path("M8 10H153L232 89V230H8Z", mid) +
    path("M153 10V89H232Z", fg) +
    path("M8 10L153 89L8 230Z", pop) +
    path("M8 230L153 89L232 230Z", fg) +
    path("M153 89L232 89V230Z", bg),
};
export function choosePattern(name) {
  if (typeof name !== "string" || !Object.hasOwn(motifs, name))
    throw new Error("choose pattern from " + Object.keys(motifs).join(", "));
  return name;
}
export function pattern(name, { background: bg, text: fg, accent: pop }, [x, y, w, h]) {
  const size = Math.min(w, h);
  const body = motifs[choosePattern(name)](bg, fg, pop, mix(bg, pop, 0.47));
  return `<g transform="translate(${x + (w - size) / 2} ${y + (h - size) / 2}) scale(${size / 240})">${body}</g>`;
}
