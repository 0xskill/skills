# Making it feel alive

Movement is what people judge. A plain puppet that hesitates is better than a detailed one that slides.

## The rules

1. **The thing leads, the hand follows.** Work out where the prop is at time t, then give the hand a point on
   it: `can.o.location = grip`, `hands=(grip, None)`. Never animate a hand and hope the prop fits.
2. **Touch, then move.** The hand arrives (2 or 3 poses), rests for one pose, and only then does the thing move.
3. **Feet do not slide.** Walk with `gait(metres walked)`: one number drives the body and the feet. Stop on a
   planted foot: choose the stopping place as a multiple of half a stride.
4. **Wind up.** Before going right, go a little left: 2 or 3 poses, a tenth of the move. Before a jump, sink.
5. **Overshoot and settle.** `keys(t, (.3, 0), (.5, -.05), (1.25, 1.06, 'i'), (1.5, .97), (1.7, 1))` gathers,
   goes too far, comes back. `ring_down()` for things that shake after a stop.
6. **Weight is time.** Heavy things start slowly ('i') and stop abruptly with a shake of the camera and dust.
   Light things start at once and float.
7. **Nothing starts together.** Eyes first, then the head (2 poses later), then the body, then the arm; tail,
   scarf and ears last. Give two characters different moments, never the same one.
8. **Hold.** After something important, keep still for 4 to 8 poses, breathing only (`wobble(t)` x .02). The
   face changes during the hold.
9. **Blink** every 2 to 4 seconds, one pose, and on every large turn of the head.
10. **Something always moves in the background**: smoke, snow, a flag, a pendulum, a bird. Slowly.

## Recipes

| Moment | How |
| --- | --- |
| Walk | `ph = walked / stride * TAU`; `lean=(.04*sin(ph), .08, .10*sin(ph))`, head turned back by the same twist, free arm `swing=.5*sin(ph)`, tail `sin(ph-.8)` |
| Pull something heavy | lean .25 forward, stride 20% shorter, the rope tight only while the foot pushes, thing moves with the body |
| Push | both hands on it, hips behind the hands, feet further back; it gives way suddenly |
| Think | eyes up and to one side, brow up, one hand to the chin, 6 poses still, then 'oh' |
| Sad | nod .25, brow 0, slant .6, 'worry', shoulders forward (`lean` .15), arms hanging still |
| Joy | squash .1 for 2 poses, hop `arc(...)`, 'laugh' and 'happy' eyes, hands above the head, land with squash .12 |
| Look at | `look=` moves first, then `head=`; if it looks for longer than 8 poses, turn the body too |
| Pick up from the ground | knees (`shift` z), then lean, hand arrives, rest, body comes up before the arm |
| Sit (animal) | `sit` 0 to 1 in 5 poses, with .06 too much, tail lands last |
| Something lands | nothing, contact pose, squash and dust in the same pose, camera `ring_down(t, t0, .05, 6, 7)` |
| Light comes on | 1.5 x too bright for one pose, down to 1 in .4 s; then the faces react, one after another |
| Cogs | `b.rotation_euler.y = meshed(turn_a, teeth_a, teeth_b, toward)`; start with one small jerk |

## Camera

- Eye height of the hero. Lower makes it big, higher makes it lonely.
- One move a shot, on a curve, starting and ending slowly. `keys(t, (0, 0), (4, 1))` on a path of three points.
- Faces: 70-100 mm. Two people: 45-55. Rooms: 30-38. The whole village: 35-40 from far away, not 20 from near.
- Pulling back from a window: move sideways round the corner while going up, or the roof fills the picture.
- A shake of .004 to .008 (`look(..., shake=.006, t=t)`) keeps a still camera alive.

## Faces

Eyes: open wide shut happy. Mouths: smile flat worry grin laugh oh oo. Change them with `pick()`, in one pose,
as printed face plates do. A change of mind is three plates: 'flat', then a blink, then 'grin'.
`oo` for effort and blowing, `oh` for surprise, `worry` with slant .5 for pleading.
Keep the face at least a quarter turned to the camera whenever it matters.
