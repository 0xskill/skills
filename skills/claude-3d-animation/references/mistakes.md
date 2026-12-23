# What goes wrong

Every line here has happened. `check` finds the first group without rendering. The second group only shows in
pictures: go through it with `look/*-draft.jpg` open, shot by shot, pose by pose.

## check finds these

| It says | Why, and what to do |
| --- | --- |
| hidden behind ... | Another character, the prop itself or a post stands between camera and face. Move the camera 20 degrees first, then the thing in the way. A dog in front of a kneeling man: put the dog at the edge and make it smaller in the picture. |
| head cut off, out of the picture | The camera follows something else, or the subject grows (a falling tree is longer than a standing one is wide). Frame the largest moment, then check the others. |
| hardly moves | Nobody does anything for a second or longer. A pause after something important is good; the first second of a shot is not the place for it. Cut into the movement: the hands are already on their way. |
| hand falls short | Move the body, lean, or step closer. Never stretch the arm. |
| foot slides | The body moves without `gait()`, or the stride is given in two places. |
| arm goes through ... | Elbow direction (`elbows=`), or a curtain, table edge or beard in the way. Move the thing: a hand waving at a window needs the curtains drawn back. If the far arm works on the near side of a tree, only its hand shows, stuck to the branches: give that job to the hand on our side. |
| arm goes through its own head | Big heads leave little room above the shoulders. Turn the chest so that shoulder comes forward (`lean`, third number) and turn the head back by as much, or tilt the head away. |
| feet hover ... above | The figure stands a little above what carries it, for longer than a hop. Usually a moving thing under it (a plane, a sledge, a tilted board): work out where its top is at the feet and put `root` there. Someone meant to float gets lifted feet (`feet=`, second number), then it is left alone. |
| arm goes through its own body | A hand low in front of a round belly, or `elbows=` pointing backwards: the sleeve sinks in and comes out of the tummy. Leave `elbows` out, or point them outwards, and give the hand something further forward. |
| camera right behind or inside ... | A tree or wall has swallowed the camera, often only for a few poses of a move. |

Going through things, hovering and hands that fall short are marked `!`, and `final` renders nothing while they are there. It sends
a shot back twice at most; what is left after that is named line by line in the reply. Something else that is meant
can stay: a head that leaves the picture at the end of a shot is an exit. The rest is repaired before the user sees the
film; a cut-off ear that is only mentioned is still cut off.

## Only your eyes find these

- **One big empty surface.** A white roof, a bare wall, a plain floor filling half the picture during a camera
  move. Put things on it (chimney, dormer, tracks, birds, tiles) and take the camera round it.
- **Hard edges in soft things.** The rim of a flat path on snow, of a halo, of a rug that is a disc. Fade it,
  break it up with bits, or use footprints instead of a path.
- **Corners on round things.** A bulb or button close to the camera needs `detail=20` or more; smoke 44.
- **Seams in a wall** built from several boxes: each has its own texture. Build it in one piece.
- **Nothing in the first second.** The hero comes in at 0.8 s: start the shot later.
- **The star is not the brightest.** Squint. If the eye goes to a window or to the snow, light the face more and
  turn the rest down.
- **Dark on dark.** A dark tree on a dark sledge at dusk: a light from behind on its edge, or a paler sky.
- **All the light at once.** Nobody sees a hundred bulbs come on together. Let it travel outwards in rings over
  1.5 seconds, each ring a little brighter, with a sound for each.
- **Everything the same blue-grey at night.** Keep the sky dark blue and let every window throw warm light on the
  snow in front of it. The last second should be clearly brighter and warmer than the first.
- **A machine that only seems to run.** Two cogs of the same colour, or a head in front of the place where they meet:
  nobody sees that one drives the other. Different colours, the meeting point free, and close enough to see the teeth.
- **On nothing.** `check` follows arms, hands and feet, not everything else: a person beside the balcony instead of on it, or
  a cog that rises while both arms point elsewhere, only shows in the draft. Ask of every thing in every shot what holds it.
- **Held by nothing.** A heavy thing with one hand behind its edge floats. Both hands under or around it, elbows
  bent, the body leaning back, until it sits where it belongs; then the hands let go.
- **Stops too early.** A sleigh that reaches the moon and hangs there. What flies keeps flying until the cut.
- **Weather through people.** Falling things pass through heads: keep them behind the actors and add a few
  large ones close to the camera.
- **A twin.** Two characters with the same body in two colours. Change height, body, head shape and ears.
- **The dog's second tail**, a hand inside a sleeve, a hat floating a centimetre above the head: look at each
  character alone once, from the front and the side, before putting it in a shot.
- **Flicker.** Fur or snow that sparkles from pose to pose: more samples, thicker fibres (`thick`), or fewer.
- **Colours paler than chosen.** The film look softens strong colours. Choose them a step stronger, and keep
  whites under #f0ece4 so they do not burn.
