# Header design

Choose one `pattern` and either a `palette` or `colors` inside `header`.

## Patterns

- `folds` layers folded sheets and a sun for map makers and paper shops.
- `routes` connects points on a grid for developer tools and automation guides.
- `tide` sets a sun above rolling waves for surfers and coastal travel accounts.
- `sprig` pairs leaf shapes with berries for gardens and nature journals.
- `orbit` draws rings and stars for astronomy clubs and science writers.
- `tiles` arranges arcs, stripes and circles for design and craft studios.
- `pulse` varies bar heights like a waveform for podcasts and field recordings.

## Palettes

Each line gives the background, title and subtitle colors in order.

- `atlas` pairs navy with ivory and mint. `#11243D` `#FFF5DD` `#82F2D0`
- `fern` pairs pine green with cream and lime. `#103C35` `#FFF9DA` `#D4F079`
- `plum` pairs deep purple with soft pink and peach. `#361C43` `#FFF0F6` `#FFA994`
- `carbon` pairs charcoal with cool white and chartreuse. `#15181D` `#F5F8FF` `#CAFA59`
- `clay` pairs cream with dark brown and brick red. `#FFF0D8` `#402321` `#B1371B`
- `lagoon` pairs pale aqua with navy and teal. `#DBF5F4` `#092F50` `#006D78`
- `iris` pairs lavender with indigo and violet. `#EEE8FF` `#241647` `#5943BF`
- `rose` pairs blush pink with burgundy and raspberry. `#FFE6EB` `#571633` `#AA2050`

## Brand colors

Replace the palette field with a complete set of three colors.

```json
{
  "title": "Field Notes",
  "subtitle": "One leaf at a time",
  "pattern": "sprig",
  "colors": { "background": "#FCF7EB", "title": "#163F33", "accent": "#A13A16" }
}
```

The pattern uses these colors and their blends. We check WCAG contrast against
the background. The title needs at least 4.5:1 and the subtitle uses `accent`
at 3:1 or higher. If a brand color fails, report the ratio and ask for an approved shade.
