"""The character sheet: everybody in cast.CHARACTERS on a plain ground, from the front, the front
quarter and the side. `node studio.mjs cast <film>` renders it."""
import cast
from cast import *

EXPOSURE = .1
people = [make() for make in cast.CHARACTERS]
wide = [max(p.k * .75, getattr(p, 'length', 0) * 1.25) for p in people]
places = [sum(wide[:i]) + wide[i] / 2 - sum(wide) / 2 for i in range(len(people))]
high = max(p.eyeline().z for p in people) * 1.45
surface(paint('#d8d2c6', 'ground', bump=0, vary=0), lambda u, v: ((u - .5) * 60, -12 + 24 * min(1, v * 1.6), 60 * max(0, v - .62) ** 1.6), 4, 60)
sky([(0, '#e9e4da'), (1, '#cfd6dc')], .7)
three_lights((0, 0, high * .5), size=max(1, high * .7), power=.9)
camera = Camera(85, 4)
across = max(sum(wide) * 1.08, high * 1.6)
SIZE = (1280, int(1280 * high * 1.22 / across / 2) * 2)       # as wide as the row, as high as the tallest
far = across * 85 / 36


def pose(t, f):
    for p, x in zip(people, places):
        p.pose((x, 0, 0), (-PI / 2, -PI / 2 + .75, 0)[f % 3])
        p.face.set(('open', 'happy', 'open')[f % 3], ('smile', 'laugh', 'flat')[f % 3])
    camera.look((0, -far, high * .60), (0, 0, high * .50))
