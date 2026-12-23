# From one sentence to shots

## 1. Find the story

A film of 12 to 40 seconds has room for one wish, one obstacle and one change. Write four lines:

- **Who** wants **what**, and why today. ("The heron who keeps the lighthouse wants the boats home before the fog.")
- **What is in the way**, something the camera can see. ("The lamp has burst.")
- **The turn**: the character does something only this character would do. ("She lets out the glow-worms she has been keeping for company.")
- **The last picture**: the world is different, and larger than the first picture. ("The beam sweeps the bay and eleven small boats turn towards it.")

Then test it with the sound off: can someone who sees only the pictures tell it back? If the answer needs a
caption or a voice, change the action, not the caption.

Give the hero one thing that makes it this hero: a job, a habit, an object it never puts down. Give every
second character something of its own to do. A character that only stands there is scenery.

## 2. Shots

- 2.5 to 5 seconds each. A 15-second film has 4 or 5 shots, a 30-second film 8 to 10.
- **The first 1.5 seconds must already be a good picture with something happening in it.** Start in the
  middle of the action: the tree is falling, not "a forest, morning".
- **What goes wrong must be readable on a phone, without the storyboard.** The thing that breaks is as large as a head
  in the picture, stands clear against what is behind it, breaks where we can see it, and everything that hung on it
  stops, falls or goes dark in the next half second. Small flat pieces flying about read as leaves; smoke in front of the
  break hides it.
- **Show the change, not before and after.** If something becomes something else (folded, carved, mended, grown), give
  it three or more stages we can follow, each held for 2 or 3 poses, with the hands doing it. A swap between two poses reads
  as a mistake.
- No two shots in a row with the same size and the same angle. Alternate: wide, close, medium, detail.
- Something new every 2 to 3 seconds: a new place, a new thing found, a light, a face that changes.
- The last shot is the largest: the camera pulls back, the lights come on, everybody is there. It is also the
  cover. **And we see the hero's face in it**: head at least 8% of the picture's height at the end, turned to us, lit. If
  the place needs more room, start on the face and end wide but with the hero in front, not the other way round.
- What has done its work leaves. A boat, plane or tool that nobody uses any more flies out of the picture or is put
  down; left hanging about, it takes the eye from the ending.
- Cut on movement: the hand reaches in one shot and arrives in the next.

Write `storyboard.md` in the film folder before any code, one block a shot:

```
s3  3.5 s  close, 85 mm, from the left, low
    happens: she holds the jar up to the dead lamp. Looks at it. Looks out at the fog. Unscrews the lid.
    begins:  jar already in the picture, glowing              ends: the first glow-worm lands on the lens
    star:    her face, then the jar      face: worry -> flat, a blink -> smile
    behind:  brass rail, coiled rope, tide table, a kettle, fog pressing on the panes      in front: blurred lamp frame
    moves:   jar, lid, glow-worms, fog, her neck feathers, rope end swinging
    sound:   glass on brass, lid turning, a soft bell a note higher for every worm
```

"moves" needs at least four entries, "behind" at least five things you could name. That line is the difference
between a set and an empty floor.

## 3. Fill the set

- **Three layers in every shot**: something out of focus close to the camera, the action, and a place that goes
  on behind it (hills, houses, a window with weather in it).
- Twenty things somebody could point at in a wide shot; eight in a close one. Repeat small parts with
  different sizes and turns (tiles, planks, jars, books, grass) instead of one large plain surface.
- A surface larger than a quarter of the picture needs a texture made of things: courses of tiles, boards,
  footprints, leaves, a rug.
- Everything belongs to the story: the lighthouse-keeper's room has charts, oil cans, a telescope, one cup, a very long bed.
- Colour: one colour for the hero that nothing else near it has; one light colour that means "good" (usually
  warm) which is missing at the beginning and fills the picture at the end.

## 4. Length and time

12 poses a second (`poses: 12`) is the look of puppet films, and half the pictures to render. Use 24 for paper
that glides or for anything that should feel like liquid. Shot lengths are whole poses: at 12 a second, steps
of 1/12 s; halves and quarters always work.

Music first when the film has a beat: at 120 BPM a beat is 6 poses, so steps, cuts and lights can all land on it.
