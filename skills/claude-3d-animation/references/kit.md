# The kit

A shot file is ordinary Python run inside Blender: the top builds the set once, `pose(t, f)` puts everything
where it is at `t` seconds (pose number `f`). `from kit.all import *` brings everything below, plus `math`,
`random`, `Vector`, `Matrix`, `noise`. Metres, radians, z up; the usual camera stands at -y and looks along +y.
Read the module you use: they are short and say what every number means.

```python
from cast import *                     # your characters; cast.py starts with: from kit.all import *
EXPOSURE = .1                          # optional
keeper, jar = heron(), Jar()           # build
STARS = [keeper, (jar.o, 1, 3)]        # who check must be able to see: all the time, or from second 1 to 3
camera = Camera(50, .4)
def pose(t, f):                        # must work for any t on its own: no counters, no random() in here
    keeper.pose((0, 0, 0), -PI/2, hands=(grip, None))
    camera.look((0, -3, 1.1), (0, 0, .8), keeper.eyeline())
```

`random` is seeded before every shot, so building is repeatable. Each shot builds its own copies: put anything
used twice into a function or class in `cast.py`.

## style.py: what it is made of

`film.json` sets the style: `felt`, `clay`, `paper` or `wood`. Everything follows it.

- `paint('#d9702f', finish)`: finish `cloth` (default), `skin`, `hair`, `hard` (wood, stone, walls), `gloss`
  (eyes, buttons), `metal`, `soft` (snow, smoke, wool), `ground`. `each=.15` gives every object its own shade.
  Any number can be changed: `paint('#eee', 'soft', rough=.3)`.
- `glass()`, `lamp()` (use `glow()` instead), `mat(...)` for something new, `rgb('#...')`.
- `boil(f)` in pose, clay only: the finger prints on figures (cloth, skin, hair) change every few poses.
- `"styleChanges": {"hairs": 0.6}` in film.json: `hairs` fewer fibres (faster), `lump` clay unevenness,
  `facets` sides of paper shapes.

## shapes.py

`ball box lathe cylinder cone ring capsule plate letters tube surface` make things; `(material, at, size...,
parent, turn)`. `lathe` turns a profile of (radius, height) pairs and is the most useful of all. `plate` cuts an
outline: `star() heart() gear()`. `tube` + `bend(o, points)` for ropes, stems, tails. `surface(m, f, nu, nv)` for
cloth and land. `empty(at, parent)` is a joint. `group(parts)` + `copies(stamp, at, size, turn)` repeat a thing
hundreds of times for free. `fuzz(o, length, count)` fibres (felt only). `glow` + `dim` for bulbs. `call(o,
'lantern')` names a prop for the checks. `world(o).translation`: where something is right now. `hide(o, flag)`.

## figure.py: Figure, for anything on two legs

```python
Figure('ferryman', tall=1.3, body='barrel', girth=.24, legs=.22, head=.15, arms=1.25, stoop=.10,
       fur='#6d5a48', muzzle=.40, ears='round', tail='thick', coat='#2f5d73', trim='#e8c66a',
       hat='cap', extras=('scarf', 'pockets'), moustache=True, eyes='bead', eye=1.1)
```

- `body` coat pear barrel slim block; `girth` widest radius, `legs` hip height, `head` head radius, all as shares
  of the height; `arms`, `limb` (thickness) as multiples; `stoop` in radians. `head_shape` ball egg wide block.
- People: `skin`, `hair` (None short mop bun long spikes), `beard`, `moustache`. Animals: `fur`, `muzzle` .1 to 1,
  `muzzle_color`, `ears` (round point long flop horn antenna), `tail` (string bush stub thick).
- `hat` beanie cap top cone hood helmet straw. `extras` buttons apron belt scarf bow backpack cape pockets heart.
- Face: `eyes` bead white dot, `eye` size, `iris`, `spread`, `nose` (None for none), `nose_size`, `blush`,
  `brows` (0 for none), `glasses` colour.
- Children: head .20 to .23, legs .26, tall under 1.1. Old people: stoop .1 to .2, legs .30. Strong: barrel,
  girth .26, head .13. Robots: block body and head, `eyes='dot'`, antenna, `nose=None`, `hair=None`. Fat birds:
  pear, legs .16, `muzzle`, coloured like the body.

`pose(at, yaw, lean, shift, head, feet, hands, elbows, swing, squash, tail, ears, flow)`; every argument is
explained in the file. `gait(metres, stride)` for `feet`; `hand(i)`; `eyeline()`; `face.set(eyes, mouth, brow,
slant, look)`. Worn things: give `.head` or `.body` as parent. Held things: put them at
`hand(0)` each pose, or put the thing somewhere and give that place to `hands=`.
`Trail(figure, start, yaw, stride, colour)` leaves footprints.

To build a part the kit does not have, parent it to `.head`, `.body` or `.root` and use `.skull.at(az, el, off)` or
`.on_body(az, z, off)` for the surface.

## beast.py: Beast, for four legs

`Beast('Moss', 'dog', tall=.45, coat=..., belly=..., points=..., collar=...)`; kinds dog cat fox bear sheep pig horse
deer, any number of a kind can be changed (`long girth limb neck head muzzle deep ears tail mane`), `antlers=True`,
`shaggy=2`. `pose(at, yaw, distance=metres walked, sit, crouch, pitch, head, stretch, ears, tail, paws, hop)`. `mouth()`
is where it carries things.

## stage.py

`light(kind, at, power, colour, size, to)`, `three_lights(on, facing)`, `sky(stops, strength)`, `Camera(lens,
fstop).look(at, to, focus, roll, lens, shake, t)`, `falling(kind, n, x, y, top, colours)` with snow rain leaves petals
confetti dust, `burst(...)` thrown bits, `smoke(at)`, `stars`, `moon(at, r)`. Those that move return a function to call
in `pose`.

## props.py

`fir round_tree forest House Room table lamp_post lantern clock_face cog fence cloud`. Starting points, not the
set: the thing the story turns on should be yours.

`House(...).light(q)` and its `door` joint; `Room(window=(x, z, wide, tall))` has a real hole, so a SUN light outside
falls through it. What comes back: `lantern()` and `lamp_post()` give `(thing, bulb)`; `clock_face(r, parent=e)` gives a
function `(hours, minutes)` for the hands, so hang it on an `e = empty(...)` to move it; `cog(teeth, size)` turns by its
`rotation_euler.y`. Cogs of the same `size` fit when their middles are `size * (teeth1 + teeth2)` apart;
`meshed(turn, teeth, other, toward)` is the turn of the second.

## film.json

`title style width height fps poses shots[{id, seconds, says}] cover{shot, at} mark styleChanges`. Any size works:
1080x1920, 1920x1080, 1080x1080, 1080x1350. `mark` is a PNG with a clear background for the top left corner, the
user's own logo, or null.

## sound.mjs

One function that returns music, cues and ambience; `start('s2', 1.3)` is second 1.3 of shot s2 in the film.

- `music.parts`: `{ voice, notes: 'C5 . E5 - | G5' }`: bars with `|`, `.` rest, `-` hold, a bar is split evenly.
  Or `{ voice, chords: 'C | Am | F | G7', pattern: '0 2 1 2' }`: chord notes by number; without a pattern the chord is
  held. Or `{ voice: 'shaker', hits: 'x . x .' }`. `gain`, `octave`, `pan`, `from`, `to` in film seconds.
- `music.levels`: per shot a number, or `{ rest: .6, flute: 0 }`. Fewer voices in quiet shots, all of them at the end.
- `cues`: `{ sound, at, gain, pan, seconds, note }`. Every contact in the picture has one: steps, taps, lights.
- Leave air: no music voice busier than the story. Two or three voices are enough for most shots.
- Write your own tune. A known one only if its composer died more than 70 years ago (folk songs, Bach, Satie).
- `sound` may be a function that returns samples at 48 kHz, for something the lists do not have.
