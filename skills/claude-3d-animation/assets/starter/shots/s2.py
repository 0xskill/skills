"""2. The flower lights up. Close, low, with the fox's face as the second thing to look at."""
from cast import *

EXPOSURE = .05
f_ = fox()
flower_at = Vector((.66, .05, land(.66, .05)))
flower = LampFlower(flower_at)
ground(paint('#7fae62', 'ground'), land, (-7, 8), (-4, 16), .12)
rnd = random.Random(4)
for i in range(140):
    x, y = rnd.uniform(-2, 3), rnd.uniform(-1.2, 4)
    if abs(y) > .30:
        for j in range(3):
            cone(paint(('#6b9c50', '#8fbb6a', '#5c8c48')[i % 3]), (x + j * .02, y, land(x, y) - .01), .012, .002, rnd.uniform(.07, .16), None, (rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), 0), 8)
forest([lambda: round_tree(1, ('#e2a33c', '#d8812f', '#c9642c'), seed=1), lambda: round_tree(1, ('#5f9a58', '#6fae62'), seed=2), lambda: fir(1, 5, seed=3)],
       [(rnd.uniform(-6, 7), rnd.uniform(4.5, 14), rnd.uniform(1.8, 3.4)) for _ in range(34)], land)
sparks = falling('dust', 60, (-.2, 1.4), (-.5, .9), 1.9, ('#ffe9b0',))
stage_sky = sky([(0, '#f2a86a'), (.25, '#8d86b8'), (1, '#34406f')], .55)
sun = light('SUN', (-6, -5, 4), 1.6, (1, .66, .42), .06, (0, 0, 0))
light('AREA', (2.6, 1.8, 2.0), 60, COOL, 1.2, (.1, 0, .9))
camera = Camera(62, .45)
STARS = [f_, flower.head]


def pose(t, f):
    boil(f)
    up = keys(t, (.3, 0), (.5, -.05), (1.25, 1.06, 'i'), (1.5, .97), (1.7, 1))        # gathers itself, springs, settles
    open_, shine = keys(t, (1.25, 0), (1.75, 1, 'b')), keys(t, (1.5, 0), (1.62, 1.5, 'o'), (2.1, 1))
    flower.pose(up + .02 * wobble(t), open_, shine)
    x = flower_at.x - .62
    back = arc(t, 1.55, 1.95, .05)
    lean = keys(t, (0, .24), (1.45, .20), (1.65, -.10, 'o'), (2.2, .10))
    clasp = ease(1.7, 2.1, t)
    chest = Vector((x + .22, 0, land(x, 0) + .62))
    f_.pose((x, 0, land(x, 0) + back), -.25 - .45 * ease(1.9, 2.5, t), (.03 * wobble(t), lean, 0), head=(-.10 * ease(2, 2.5, t), .14 - .20 * ease(1.2, 1.7, t), .10 * math.sin(t * 7) * (t > 2.2)),
            hands=(None, None) if clasp == 0 else (f_rest(0).lerp(chest + Vector((0, -.03, 0)), clasp), f_rest(1).lerp(chest + Vector((0, .03, .02)), clasp)), tail=.3 * wobble(t, 2) + .6 * math.sin(t * 11) * (t > 2), ears=(.3 * back * 10, .3 * back * 10))
    f_.face.set(pick(t, (0, 'open'), (.6, 'shut'), (.7, 'open'), (1.5, 'wide'), (2.15, 'happy')), pick(t, (0, 'flat'), (1.0, 'oo'), (1.5, 'oh'), (2.15, 'laugh')), .9 * (t > 1.4), .2 * (t < 1.4), (0, -.3 + .8 * ease(.9, 1.4, t)))
    stage_sky.default_value = .55 - .15 * ease(1.4, 1.8, t)
    sparks(t)
    pull = ease(0, 3.5, t)
    camera.look((.56 - .14 * pull, -3.30 - .15 * pull, .92 + .06 * pull), (.45 - .07 * ease(.6, 1.4, t), 0, .68 + .05 * pull), f_.eyeline(), shake=.004, t=t)


def f_rest(i):
    """Where a hanging hand is, so it can leave from there."""
    side = 1 if i else -1
    return world(f_.body) @ Vector((.05, side * (f_.shoulder_y + .06), f_.shoulder_z - sum(f_.arm) * .88))
