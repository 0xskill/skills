# Pick the art direction

Set both `pattern` and `colors` explicitly. Use one pattern name for a carousel or three distinct names in order for a banner set. Choose one palette or supply the buyer's colors for the whole set.

## Patterns

- `tiles` combines modules for toolkits, catalogs and collections.
- `waves` pairs a sun with ripples for travel, wellness or recurring rhythms.
- `steps` uses rising bars for progress, training and milestones.
- `buds` suits plants, food and work that grows over time.
- `orbits` suits science, connected systems and collaboration.
- `weave` crosses ribbons for textiles, craft and interdependent workflows.
- `rings` suits focus, targets and measurement.
- `folds` turns a corner of a sheet for documents, editing and print.

## Colors

- `linen` — cream, navy and rust for print or craft.
- `cobalt` — cool white, ink and blue for technical guides.
- `grove` — pale mint, pine and green for nature or education.
- `reef` — deep teal, ivory and lime for crisp product announcements.
- `iris` — violet, white and aqua for experiments or creative work.
- `ember` — charcoal, cream and orange for talks and events.
- Brand option — `"colors":{"background":"#FFF7E8","text":"#1C2549","accent":"#AE3217"}`. Supply exactly three opaque #RRGGBB colors. Text and accent each need 4.5:1 against the background.

## Optional drawing

Use `art` for one original, text-free SVG fragment in a clipped 100 × 100 square. Coordinates start at the upper left. Keep strokes inside the edges. Put all words in measured fields. Use no logos. For example, draw a folded sheet with a check mark.

```json
{
  "art": "<g stroke='#142047' stroke-width='3' stroke-linejoin='round'><path d='M17 7H58L83 32V93H17Z' fill='#FFFFFF'/><path d='M58 7V32H83' fill='#A4C7FF'/><polyline points='32,57 46,71 69,45' stroke='#244FD1' stroke-width='6' fill='none'/></g>"
}
```

Use closed tags and quoted attributes. The default fill is the accent. Only `path` (d), `rect` (x y width height rx ry), `circle` (cx cy r), `ellipse` (cx cy rx ry), `line` (x1 y1 x2 y2), `polygon` and `polyline` (points) and `g` are supported. Coordinates use plain decimal numbers without units.

Use `fill` and `stroke` with #RGB, #RRGGBB or `none`. Other allowed attributes are `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `fill-rule`, `opacity`, `fill-opacity` and `stroke-opacity`. No SVG root, text, scripts, images, foreignObject, references, event handlers, entities, transforms or styles. Stay within 24,000 characters, 256 shapes and 12 group levels. Inspect the result for meaningful shapes and contrast.
