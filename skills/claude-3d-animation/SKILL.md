---
name: claude-3d-animation
description: Turn one sentence into a finished 3D animated short with characters and a story, made in Blender entirely by code - no models, no stock, no video generator. Claude writes the story and storyboard, builds jointed characters with changeable faces, sets, light and camera in Python, animates walks, hands and props, checks every pose for hidden faces, sliding feet and hands that miss, makes music and sound effects, renders with Cycles and hands over an MP4 with a cover. Felt puppets, clay, folded paper or painted wood; upright, square or wide. Use it whenever someone wants a 3D cartoon, stop-motion or claymation style film, a puppet or toy animation, an animated greeting, a mascot story, a children's story as a film, a Blender animation from a prompt, or asks Claude to animate a character in 3D, even if they do not say "skill" or "Blender".
license: Proprietary. Licensed under the 0xskill terms at https://0xskill.com/terms
compatibility: Needs Blender 5.0 or newer (free, macOS, Windows or Linux), Node.js 22+, FFmpeg on PATH, a shell, and several hours of computer time for a 30-second film at full quality (a graphics card is strongly advised; faster settings exist). Works offline. The agent must be able to look at images.
metadata:
  version: "1.0.0"
  updated: "2026-12-23"
---

# Claude 3D Animation

One sentence becomes a short film: `film.mp4` with sound, a smaller copy, a cover and a contact sheet. Everything in
it is built from code and rendered in the user's own copy of Blender: shapes, characters, light, movement, music. (This
is an independent skill, not a product of the Blender Foundation.)

The bar: a stranger watches it once with the sound off, can tell the story back, and remembers the character.
A well-lit doll that slides across an empty floor fails, however good one still looks.

Reply in the language the user writes in. `<skill>` is the folder this file is in; `studio` below means
`node <skill>/scripts/studio.mjs`. Make the film in the user's folder.

## Before you start

`studio doctor` finds Blender, FFmpeg and the graphics card. If Blender is missing, say so and give the install line
it prints; do not install it without asking. Films on one computer take turns:
a second render waits for the first.

Tell the user early how long it will take. Measured on an Apple M4 (10 GPU cores), a 1080x1920 picture takes 16 to 23
seconds in felt with all its hairs, 9 to 13 seconds in clay and 7 to 8 in paper, and a film needs 12 pictures a second:
**a 15-second film renders in 22 minutes (paper), half an hour (clay) or an hour (felt), a 30-second felt film in about
two hours**, plus your own work and every picture that is rendered again (a quarter to a third more is normal). A
machine without a graphics card needs many times that. `final` prints an estimate for this machine after three
pictures. Ways to save time are at step 7.

Work through the steps without stopping for approval, unless the user asked to see the storyboard first.

## Steps

### 1. Story and storyboard

Read `references/story.md`. Write `storyboard.md`: the four lines of the story, then every shot with what happens,
size and lens, the star, what is in front and behind, what moves, sound. Choose the style with the table in
`references/look.md`. If the user named none, take the one that fits this story, not the one in the starter.

### 2. The cast

```sh
studio new <film> --style paper        # copies a small complete film; read its cast.py and shots/s1.py once
```

Read `references/kit.md`. Write `film.json` and `cast.py` for this story, then **delete the starter's fox, sheep, flower,
watering can and shots**: whoever sees them in two films has seen a template. Give each character different proportions, body
and head, not only other colours. Then `studio cast <film>` and look at `look/cast.jpg`: could you tell them apart as black
shapes? Is anything floating, doubled or sunk in? Fix it here, where it costs seconds.

### 3. The sets and the first pictures

Write each `shots/<id>.py`: set, light, camera and the main movement. `studio still <film> s1 --at 0,1.5,3` shows its
beginning, middle and end. Look at every shot like that before animating details: is the subject large enough, is there
something in front of and behind it, is the first picture already good, is any surface bare?

### 4. Movement

Read `references/motion.md`, then animate: things lead and hands follow, feet by `gait()`, wind-up and settling,
faces that change, something small moving behind. Everything is a function of `t`.

### 5. Check, draft, look, repeat

```sh
studio check <film>                    # seconds a shot, no rendering
studio draft <film>                    # every pose small, with sound: 1 to 3 s a picture
```

Fix what `check` finds. Lines marked `!` are things that go through each other, hover or are held by no hand: they are
never meant, and `final` does not render with them. If another line stays, say why in one sentence in `storyboard.md`.
Then open every `look/<shot>-draft.jpg` (six pictures a second) and go through it pose by pose with the list in
`references/mistakes.md`. Write down the three worst things as a stranger would say them, fix those, and draft the
changed shots again. **At least three rounds.** The first draft is never the film; spend most of your effort here.
`sound.mjs` belongs to this step too: cues sit on the pictures they belong to.

### 6. A full-size look

`studio still <film> <shot> --at ... --size 1080 --samples 40` for one moment of every shot. Small pictures hide coarse
edges, thin fibres and seams.

### 7. Render

```sh
studio final <film>                    # resumes where it stopped; start it in the background
studio final <film> --speed saver      # two thirds of the size, scaled up: about half the time
studio final <film> --speed quick      # Blender's fast engine: flatter light, minutes instead of hours
```

`final` runs `check` first. If something still goes through something or a hand misses what it holds, it renders
nothing and lists the lines. Repair all of them, draft those shots, look, and run `final` again: **two rounds at
most**. What is left then is rendered, and `final` and `cut` print it: name every one of those lines in your reply,
with its second, in plain words ("at 0:07 her sleeve cuts through the cheese for half a second"). `check` follows arms,
hands and feet only: a person beside the balcony instead of on it or a cog rising by itself is for your eyes in the
draft, under the same two rounds.

If your tool stops commands after ten minutes, use `--minutes 9` and run it again until nothing is left. Do not end your
turn while pictures are missing. `--redo 2-3.5` renders those seconds of one shot again. Other ways to save: fewer
seconds, 8 instead of 12 poses for a choppier look (`"poses": 8`), `"styleChanges": {"hairs": 0.5}` for felt.

As shots finish, look at three pictures of each at full size: noise, flicker in fur, things passing through things.

### 8. Cut and hand over

`studio cut <film>` writes `film.mp4`, `film-small.mp4` (at most 8 MB; `--small 20` for more), `contact.jpg` and `cover.png`
from `cover` in film.json. `studio cover <film> --shot s4 --at 2.5 --frame 1920x1080 --lens 24` makes a wide one. Look at
the contact sheet and the cover. Hand over:

- the paths, length, size and loudness from the tool's output;
- the story in two sentences and which style;
- every fault `cut` lists as still in the film, one by one, and what you saw yourself and could not repair;
- what you did not do or could not check: you saw single pictures, never the film playing, and did not hear the sound;
- how to change it: which file holds what, and `final` again (only changed shots are rendered again).

## Rules

- No known characters, brands, logos or real people's likenesses. If the user asks for one, make an original character
  that keeps the job and the mood, and say so. The user's own mascot or logo is fine.
- No text in the picture unless the story needs a sign or a clock; no captions unless asked for.
- Everything made here may be used commercially: shapes, music and sounds come from this code. Blender's licence does
  not cover what is made with it. Do not download models, textures, fonts or music into the film.
- Never call the film hand-made, stop motion or filmed. It is 3D animation in that style.

## Files

- `references/story.md`: from a sentence to shots; filling the set.  `references/motion.md`: rules and recipes for
  movement, camera, faces.  `references/look.md`: styles, colour, light, lenses, characters.  `references/kit.md`: the
  functions, film.json, sound.mjs.  `references/mistakes.md`: what goes wrong and how to see it.
- `scripts/studio.mjs`: all commands; `--help` lists voices, drums and sounds.
- `assets/starter/`: the project to copy; `kit/` in it holds the tools and may be extended for a film.

## Blender on this computer

Found by itself in the usual places: `/Applications/Blender.app` (macOS), `C:\Program Files\Blender Foundation\Blender 5.x\`
(Windows), `blender` on PATH, `/snap/bin`, `/opt/blender*`, `~/blender-5*` (Linux). Anywhere else, set `BLENDER` to the program
file. The graphics card is chosen by itself: OptiX, CUDA, HIP, Metal or oneAPI, else the processor. This was built and
measured with Blender 5.2 on macOS; the paths for Windows and Linux follow Blender's own installers but were not run there.
