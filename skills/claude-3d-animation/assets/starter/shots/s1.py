"""1. Up the hill with the watering can. The walk sets the pace; the water starts on the stop."""
from cast import *

EXPOSURE = .15
STOP, STRIDE = 1.75, .78          # seconds of walking, metres for two steps
f_ = fox()
wool = sheep()
flower_at = Vector((.66, .05, land(.66, .05)))
flower, can = LampFlower(flower_at), Can()
ground(paint('#7fae62', 'ground'), land, (-7, 8), (-4, 16), .12)
drops = [ball(paint('#8fd0ea', 'gloss'), (0, 0, -9), (.010, .010, .020), detail=10) for _ in range(26)]
rnd = random.Random(4)
for i in range(170):              # grass and stones, thick near the path so the ground is never bare
    x, y = rnd.uniform(-3.5, 4), rnd.uniform(-1.2, 5)
    if abs(y) > .35:
        for j in range(3):
            cone(paint(('#6b9c50', '#8fbb6a', '#5c8c48')[i % 3]), (x + j * .02, y, land(x, y) - .01), .012, .002, rnd.uniform(.07, .16), None, (rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), 0), 8)
forest([lambda: round_tree(1, ('#e2a33c', '#d8812f', '#c9642c'), seed=1), lambda: round_tree(1, ('#5f9a58', '#6fae62'), seed=2), lambda: fir(1, 5, seed=3)],
       [(rnd.uniform(-6, 7), rnd.uniform(4.5, 14), rnd.uniform(1.8, 3.4)) for _ in range(34)], land)
House((-2.1, 6.2, land(-2.1, 6.2)), .25, wide=2.4, walls='plank', color='#c65d46', roof_color='#54616e', seed=2, windows=((.26, .55),))
fence(-3.4, 2.3, 3.4, 2.5, land)
puffs = [cloud((-3.5, 17, 6.2), 1.3), cloud((2.8, 18, 7.4), 1.7, seed=4)]
sky([(0, '#f9d9a8'), (.25, '#bfe0e6'), (1, '#6fb2d6')], .75)
light('SUN', (-6, -5, 7), 3.2, (1, .82, .60), .06, (0, 0, 0))
light('AREA', (2.5, -3, 2.2), 45, COOL, 3, (0, 0, .8))
for x, y, s in ((-.95, -1.60, .15), (-.70, -1.75, .11), (-.15, -1.80, .10), (.55, -1.78, .12), (.80, -1.62, .17), (1.05, -1.5, .12)):      # out of focus, close to us
    copies(group([ball(paint('#e9695a'), (0, 0, s), (s * .55, s * .55, s * .4)), tube(paint('#4c8a4a'), [(0, 0, 0), (0, 0, s)], .012)]), (x, y, land(x, y) - .02), 1.6)
camera = Camera(46, .5)
STARS = [f_, (flower.head, 1.2, 4.5)]


def pose(t, f):
    boil(f)
    walked = STRIDE * 1.5 * clamp(t / STOP)      # one speed, and it stops on a planted foot
    x = flower_at.x - .62 - STRIDE * 1.5 + walked
    walking = t < STOP
    ph = walked / STRIDE * TAU
    tip = keys(t, (STOP + .1, 0), (STOP + .45, -.12), (STOP + .85, .50), (4.1, .50), (4.4, .20))     # back a little, then over
    lean = .10 * walking + .22 * ease(STOP, STOP + .6, t) + .05 * ring_down(t, STOP, 1, 2, 5)
    grip = Vector((x + .30 + .05 * ease(STOP, STOP + .8, t), -.02, land(x, 0) + .47 + .07 * ease(STOP, STOP + .6, t) + .012 * math.sin(2 * ph) * walking))
    can.o.location, can.o.rotation_euler = grip, (0, tip + .06 * math.sin(2 * ph) * walking, 0)
    f_.pose((x, 0, land(x, 0)), 0, (.04 * math.sin(ph) * walking, lean, .10 * math.sin(ph) * walking), head=(-.35 + .25 * ease(STOP, STOP + .5, t), .06 + .16 * ease(STOP, STOP + .5, t), .05 * math.sin(ph) + keys(t, (2.8, 0), (3.1, .20), (3.6, .20), (3.9, -.10))),
            feet=f_.gait(walked, STRIDE), hands=(grip + Vector((0, -.02, .015)), None), swing=(0, .5 * math.sin(ph) * walking), tail=.5 * math.sin(ph - .8) * walking + .25 * wobble(t))
    f_.face.set(pick(t, (0, 'open'), (.9, 'shut'), (1.0, 'open'), (2.7, 'happy')), pick(t, (0, 'smile'), (STOP, 'oo'), (2.7, 'smile')), .3, .2 * (t > STOP), (0, -.5 * (t > STOP)))
    flower.pose(.03 * wobble(t, 1.5) + .06 * ease(3.4, 4.5, t), 0, 0)
    spout, wet = can.spout(), STOP + .8
    for i, o in enumerate(drops):
        age = (t - wet - i * .021) % .55
        falls = wet + i * .021 < t < 4.2
        o.location = spout + Vector((.16 * age + .02 * math.sin(i * 2.4), .02 * math.cos(i * 2.4), -2.4 * age * age)) if falls and spout.z - 2.4 * age * age > land(.6, 0) else (0, 0, -9)
    look_up = ease(2.4, 2.8, t)
    wool.pose((1.75, 1.35, land(1.75, 1.35)), -2.5, head=(.3 * wobble(t, .6), .55 - .75 * look_up, 0), stretch=1 - look_up, ears=(.2 * look_up, .2 * look_up), tail=wobble(t, 3))
    wool.face.set('wide' if 2.6 < t < 3.4 else 'open', pick(t, (0, 'flat'), (2.6, 'oh'), (3.4, 'smile')))
    for i, c in enumerate(puffs):
        c.location.x = (-3.5, 2.8)[i] + .05 * t
    x, push = keys(t, (.1, -.50), (STOP + .3, .42)), ease(0, 4.5, t, 'l')       # goes along, stops a little later than the fox
    camera.look((x - .10, -3.65 + .45 * push, 1.15 - .10 * push), (x, 0, .64), f_.eyeline(), shake=.006, t=t)
