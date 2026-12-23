"""Set pieces to start from. They take colours and sizes; build what your story needs the same way."""
import math
import random

from mathutils import Matrix, Vector, noise

from .clock import TAU
from .shapes import (PI, ball, box, call, cone, copies, cylinder, dim, empty, fuzz, gear, glow, group, lathe, letters, plate, ring,
                     scene, surface, tube, world)
from .stage import light
from .style import STYLE, glass, paint, rgb


# ---------- plants ----------
def fir(tall, tiers=6, colors=('#1d5c3f', '#28704d', '#1b5548'), snow=0.0, seed=0, parent=None):
    """A fir in folded skirts; snow 0..1 lies on top. Returns its parts, ready for group()."""
    rnd, e = random.Random(seed), empty(parent=parent)
    parts = [e, cone(paint('#5b3a22', 'hard'), (0, 0, 0), .045 * tall, .03 * tall, .26 * tall, e)]
    n = 84 if not STYLE.facets else 14
    for i in range(tiers):
        k = 1 - i / tiers
        r, z, h = .26 * tall * k ** 1.12 + .022 * tall, tall * (.17 + .80 * i / tiers), min(tall * (.30 - .10 * i / tiers), tall - tall * (.17 + .80 * i / tiers))
        turn = rnd.random() * TAU
        fold = lambda a: (.10 * math.sin(a * 7 + turn) + .05 * noise.noise((math.cos(a) * 2, math.sin(a) * 2, turn))) if not STYLE.facets else .12 * (round(a / TAU * n) % 2)

        def at(a, q, off=0.0):
            wide = (r * (1 - q) ** .85 + (.012 if i < tiers - 1 else .002) * tall) * (1 + fold(a) * (1 - q)) + off * .8
            return wide * math.cos(a), wide * math.sin(a), z + h * q - .10 * r * (1 + math.sin(a * 7 + turn)) * (1 - q) ** 2 + off * .6
        s = surface(paint(colors[(seed + i) % len(colors)], 'hair'), lambda u, v: at(u * TAU, v), n, 10, parent=e)
        parts.append(fuzz(s, .045 * tall * (.42 + .58 * k), int(2300 * k + 300), .0045 * tall ** .5, .25, seed=i))
        if snow:
            edge = lambda a: max(.06, min(.94, 1.05 - .62 * snow + .42 * noise.noise((math.cos(a) * 1.6 + 3, math.sin(a) * 1.6, turn)) + .10 * math.sin(a * 9 + turn)))
            thick = .030 * tall * (.5 + .5 * k)
            parts.append(surface(paint('#f2f6fc', 'soft'), lambda u, v: at(u * TAU, edge(u * TAU) + (1 - edge(u * TAU)) * v, thick * math.sqrt(1 - (1 - v) ** 5) - .004 * tall), n, 8, parent=e))
    return parts


def round_tree(tall, leaves='#6fa84f', trunk='#6b4630', seed=0, parent=None, puffs=9):
    """A trunk with a crown of balls: orchards, parks, cut-paper woods, autumn (try two or three colours)."""
    rnd, e = random.Random(seed), empty(parent=parent)
    leaves = [leaves] if isinstance(leaves, str) else leaves
    parts = [e, cone(paint(trunk, 'hard'), (0, 0, 0), .055 * tall, .035 * tall, .62 * tall, e)]
    for i in range(puffs):
        a, q = i * 2.399, (i + .5) / puffs
        r = .24 * tall * math.sqrt(1 - (2 * q - 1) ** 2) * .9
        o = ball(paint(leaves[i % len(leaves)], 'hair'), (r * math.cos(a), r * math.sin(a), tall * (.52 + .40 * q)), tall * rnd.uniform(.15, .20), e, detail=26, lump=2.4)
        parts.append(fuzz(o, .03 * tall, 700, .004))
    return parts


def forest(makers, places, height=lambda x, y: 0.0, size=(.85, 1.2), seed=1):
    """Plant copies: makers are functions that build one tree 1 m tall, places a list of (x, y, tall)."""
    rnd, stamps = random.Random(seed), []
    for make in makers:
        stamps.append(group(make(), 'tree'))
        scene.collection.children.unlink(stamps[-1]) if stamps[-1].name in scene.collection.children else None
    return [copies(stamps[i % len(stamps)], (x, y, height(x, y) - .03 * tall), tall * rnd.uniform(*size), rnd.random() * TAU) for i, (x, y, tall) in enumerate(places)]


# ---------- buildings ----------
class House:
    """A small house facing -y. walls: plaster plank stone brick. light(0..1) turns its windows on, and with them the
    warm light that falls on the ground before the door."""

    def __init__(self, at=(0, 0, 0), turn=0.0, wide=3.0, deep=2.4, tall=1.9, roof=.75, walls='plaster', color='#d8c3a0', roof_color='#8c3f32',
                 door='#3d6b72', door_at=-.25, windows=((.28, .52),), window=(.62, .72), trim='#f0e6d2', snow=0.0, chimney=.3, seed=0, lit=(1, .62, .26)):
        """windows: ((x, z), ...) as shares of the front, door_at likewise (None for no door). roof: pitch, .4 low to 1.4 steep."""
        self.root, self.wide, self.deep, self.tall, rnd = call(empty(at, None, (0, 0, turn)), 'house'), wide, deep, tall, random.Random(seed)
        self.lamps, w2, front, m = [], wide / 2, -deep / 2, paint(color, 'hard', each=.10)
        top = tall + w2 * roof if roof else tall
        self.ridge = top
        plate(paint(color, 'hard'), [(-w2, 0), (w2, 0), (w2, tall), (0, top), (-w2, tall)], deep, (0, 0, 0), self.root, bevel=.02)
        step = .16 if walls in ('plank', 'brick') else .30
        if walls in ('plank', 'brick'):
            for i in range(int(tall / step)):
                z = (i + .5) * step
                n = 1 if walls == 'plank' else int(wide / .36)
                for j in range(n):
                    span = wide / n
                    x = -w2 + (j + .5) * span + (span / 2 if i % 2 and n > 1 else 0)
                    if x + span * .4 < w2 or n == 1:
                        box(m, (x, front - .012, z), (span - .02, .045, step - .02), self.root, .012)
        elif walls == 'stone':
            for i in range(int(wide * tall * 9)):
                ball(m, (rnd.uniform(-w2 + .1, w2 - .1), front, rnd.uniform(.05, tall)), (rnd.uniform(.10, .20), .05, rnd.uniform(.07, .12)), self.root, detail=14)
        slope, half = math.atan2(top - tall, w2), math.hypot(w2, top - tall) + .22
        for side in (-1, 1):
            mid = Vector((side * (w2 + .12) / 2, 0, (tall + top) / 2 + .02))
            box(paint(roof_color, 'hard'), mid, (half, deep + .40, .09), self.root, .02, (0, side * slope, 0))
            rows = max(3, int(half / .24))
            for r in range(rows):        # courses of tiles, so a roof is never one bare sheet
                q = (r + .5) / rows - .5
                box(paint(roof_color, 'hard', each=.16), mid + Matrix.Rotation(side * slope, 3, 'Y') @ Vector((q * half, 0, .055)), (half / rows + .05, deep + .44, .035), self.root, .012, (0, side * slope - side * .07, 0))
            if snow:
                surface(paint('#f2f6fc', 'soft'), lambda u, v: mid + Matrix.Rotation(side * slope, 3, 'Y') @ Vector(((u - .5) * half * 1.03, (v - .5) * (deep + .5),
                        .07 + .15 * snow * (1 - abs(2 * u - 1) ** 6) ** .5 * (1 - abs(2 * v - 1) ** 6) ** .5 * (1 + .4 * noise.noise((u * 5, v * 5, side + seed))))), 26, 26, parent=self.root)
        if chimney is not None:
            x = chimney * w2
            z = top - abs(x) * roof
            box(paint('#93503c', 'hard'), (x, .1, z + .16), (.34, .34, .80), self.root, .02)
            box(paint('#6e3b2c', 'hard'), (x, .1, z + .58), (.44, .44, .09), self.root, .02)
            self.chimney = world(self.root) @ Vector((x, .1, z + .68))
        for x, z in windows:
            self._window(x * wide, z * tall, window, trim, front, lit)
        if door_at is not None:
            x = door_at * wide
            box(paint(trim, 'hard'), (x, front - .02, .56), (.74, .08, 1.18), self.root, .02)
            self.door = empty((x - .30, front - .06, 0), self.root)          # hinge: turn it to open
            box(paint(door, 'hard'), (.30, 0, .54), (.60, .06, 1.06), self.door, .02)
            ball(paint('#d8b04a', 'metal'), (.52, -.05, .52), .032, self.door, detail=14)
            box(paint('#9a948c', 'hard'), (x, front - .22, .05), (.95, .42, .10), self.root, .03)
        self.spill = light('AREA', (0, front - .5, tall * .75), 0, lit, wide * .5, None, self.root)
        self.light(1)

    def _window(self, x, z, size, trim, front, lit):
        w, h, m = size[0], size[1], paint(trim, 'hard')
        o = box(paint('#ffffff'), (x, front - .015, z), (w, .03, h), self.root, 0)
        o.data = o.data.copy()
        o.data.materials[0] = glow((0, 0, -99), .01, lit, 0).data.materials[0]
        o.color = (*lit, .15)
        self.lamps.append(o)
        for at, s in (((x, z - h / 2), (w + .16, .12, .07)), ((x, z + h / 2), (w + .12, .09, .06)), ((x - w / 2, z), (.06, .09, h)), ((x + w / 2, z), (.06, .09, h)), ((x, z), (.03, .06, h)), ((x, z), (w, .06, .03))):
            box(m, (at[0], front - .04, at[1]), s, self.root, .01)

    def light(self, amount, flicker=0):
        for i, o in enumerate(self.lamps):
            dim(o, 1.5 * amount * (1 + .06 * math.sin(flicker * 1.7 + i * 2)))
        self.spill.data.energy = 6 * self.wide * amount


class Room:
    """An inside corner open towards the camera (-y): floor, back wall, side walls, a real window."""

    def __init__(self, wide=5.0, deep=4.0, tall=2.8, wall='#7c9a92', floor='#8a5a38', board=.30, window=(1.1, 1.5, 1.0, 1.2), trim='#efe4cf', sides=(True, True)):
        """window: (x, z, wide, tall) of a hole in the back wall, or None. Light set outside it falls in."""
        m, y = paint(wall, 'hard'), deep / 2
        n = int(wide / board)
        for i in range(n):
            box(paint(floor, 'hard', each=.14), (-wide / 2 + (i + .5) * wide / n, 0, -.03), (wide / n - .008, deep, .06), None, .006)
        box(paint('#2a1b12', 'hard'), (0, 0, -.08), (wide, deep, .06), None, 0)       # seen through the gaps
        if window:
            x, z, w, h = window
            left, right = x - w / 2 + wide / 2, wide / 2 - x - w / 2
            box(m, (-wide / 2 + left / 2, y, tall / 2), (left, .12, tall), None, 0), box(m, (wide / 2 - right / 2, y, tall / 2), (right, .12, tall), None, 0)
            box(m, (x, y, (z - h / 2) / 2), (w, .12, z - h / 2), None, 0), box(m, (x, y, (tall + z + h / 2) / 2), (w, .12, tall - z - h / 2), None, 0)
            for at, s in (((x, z - h / 2), (w + .24, .30, .07)), ((x, z + h / 2), (w + .16, .18, .08)), ((x - w / 2, z), (.08, .18, h)), ((x + w / 2, z), (.08, .18, h)), ((x, z), (.04, .06, h)), ((x, z), (w, .06, .04))):
                box(paint(trim, 'hard'), (at[0], y - .04, at[1]), s, None, .012)
        else:
            box(m, (0, y, tall / 2), (wide, .12, tall), None, 0)
        for on, side in zip(sides, (-1, 1)):
            if on:
                box(m, (side * (wide / 2 + .06), 0, tall / 2), (.12, deep, tall), None, 0)
        box(paint(trim, 'hard'), (0, y - .08, .08), (wide, .05, .16), None, .012)


# ---------- things ----------
def table(at, size=(1.4, .7, .75), color='#9a6a40', parent=None):
    """Its top is exactly at[2] + size[2]: put things there, rest hands there."""
    e, (w, d, h), m = call(empty(at, parent), 'table'), size, paint(color, 'hard')
    box(m, (0, 0, h - .03), (w, d, .06), e, .015)
    for x in (-1, 1):
        for y in (-1, 1):
            box(m, (x * (w / 2 - .07), y * (d / 2 - .07), (h - .06) / 2), (.07, .07, h - .06), e, .012)
    return e


def lamp_post(at, tall=2.4, color='#2c3036', light_color=(1, .55, .20), power=9):
    """Returns (post, bulb); add a POINT light at the bulb if it should light the ground."""
    e, m = call(empty(at), 'lamp post'), paint(color, 'metal', metal=.3, rough=.5)
    lathe(m, [(0, 0), (.13, 0), (.13, .06), (.06, .16), (.035, .30), (.028, tall - .30), (.06, tall - .26), (0, tall - .25)], (0, 0, 0), e)
    bulb = glow((0, 0, tall - .10), .085, light_color, power, e)
    lathe(glass(), [(.07, tall - .24), (.13, tall + .06)], (0, 0, 0), e, sides=8)
    cone(m, (0, 0, tall + .05), .17, .02, .16, e, sides=8)
    return e, bulb


def lantern(parent=None, size=.22, color='#b8863a', light_color=(1, .55, .18), power=14):
    """Hangs from its own origin: put the origin in a hand. Returns (lantern, bulb)."""
    e, m, s = call(empty(parent=parent), 'lantern'), paint(color, 'metal'), size
    tube(m, [(s * .42 * math.sin(a), 0, -s * .42 + s * .42 * math.cos(a)) for a in [i * PI / 12 - PI / 2 for i in range(13)]], s * .035, e)
    cone(m, (0, 0, -s * .72), s * .50, s * .10, s * .26, e, sides=12)
    lathe(glass(), [(s * .36, -s * 1.52), (s * .40, -s * 1.10), (s * .36, -s * .72)], (0, 0, 0), e, sides=20)
    cylinder(m, (0, 0, -s * 1.66), s * .46, s * .14, e, bevel=.02)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        tube(m, [(s * .42 * math.cos(a), s * .42 * math.sin(a), -s * 1.54), (s * .42 * math.cos(a), s * .42 * math.sin(a), -s * .68)], s * .025, e)
    return e, glow((0, 0, -s * 1.16), s * .17, light_color, power, e)


def clock_face(r, at=(0, 0, 0), parent=None, turn=(0, 0, 0), dial='#f4ead2', rim='#b8863a', ink='#2b2118', numbers=True):
    """Faces -y. Returns set_time(hours, minutes) for the hands."""
    e = call(empty(at, parent, turn), 'clock')
    face = cylinder(paint(dial, 'hard'), (0, 0, 0), r, .06 * r, e, (PI / 2, 0, 0), bevel=.01 * r)
    face.location.y = .03 * r
    ring(paint(rim, 'metal'), (0, -.02 * r, 0), r, .07 * r, e, (PI / 2, 0, 0))
    dark = paint(ink, 'hard')
    for i in range(12):
        a = i * TAU / 12
        if numbers:
            letters(dark, str(i or 12), .25 * r, (.76 * r * math.sin(a), -.045 * r, .76 * r * math.cos(a)), e, depth=.01 * r)
        else:
            box(dark, (.82 * r * math.sin(a), -.04 * r, .82 * r * math.cos(a)), (.035 * r, .03 * r, .14 * r), e, .004 * r, (0, a, 0))
    hour, minute = empty((0, -.07 * r, 0), e), empty((0, -.10 * r, 0), e)
    plate(dark, [(-.045 * r, -.10 * r), (.045 * r, -.10 * r), (.035 * r, .36 * r), (0, .50 * r), (-.035 * r, .36 * r)], .025 * r, (0, 0, 0), hour, bevel=.004 * r)
    plate(dark, [(-.032 * r, -.14 * r), (.032 * r, -.14 * r), (.022 * r, .60 * r), (0, .72 * r), (-.022 * r, .60 * r)], .025 * r, (0, 0, 0), minute, bevel=.004 * r)
    ball(paint(rim, 'metal'), (0, -.11 * r, 0), .06 * r, e, detail=18)

    def set_time(hours, minutes=0.0):
        hour.rotation_euler, minute.rotation_euler = (0, (hours % 12 + minutes / 60) * TAU / 12, 0), (0, minutes * TAU / 60, 0)
    return set_time


def cog(teeth=12, size=.03, thick=.08, color='#b8863a', at=(0, 0, 0), parent=None):
    """A cog facing -y, its radius about size * teeth; turn it by setting rotation_euler.y. See gear() and meshed()."""
    e, r = empty(at, parent), size * teeth
    plate(paint(color, 'metal'), gear(teeth, size), thick, (0, 0, 0), e, bevel=.004)
    ring(paint(color, 'metal'), (0, -thick / 2, 0), r * .52, r * .07, e, (PI / 2, 0, 0))
    cylinder(paint('#5a4632', 'metal'), (0, thick * .8, 0), r * .16, thick * 1.7, e, (PI / 2, 0, 0))
    return e


def fence(x0, y0, x1, y1, height=lambda x, y: 0.0, color='#c9b48c', tall=.7, step=.42):
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / step))
    a, m = math.atan2(y1 - y0, x1 - x0), paint(color, 'hard', each=.12)
    at = lambda q: (x0 + (x1 - x0) * q, y0 + (y1 - y0) * q)
    for i in range(n + 1):
        x, y = at(i / n)
        box(m, (x, y, height(x, y) + tall / 2 - .05), (.07, .05, tall), None, .014, (0, 0, a))
        if i:
            px, py = at((i - 1) / n)
            for z in (.34, .72):
                p, q = Vector((px, py, height(px, py) + z * tall)), Vector((x, y, height(x, y) + z * tall))
                o = box(m, (p + q) / 2, ((q - p).length, .03, .06), None, .01)
                o.rotation_euler = (q - p).to_track_quat('X', 'Z').to_euler()


def cloud(at, size=1.0, color='#f4f1ea', seed=0, puffs=7):
    rnd, e = random.Random(seed), empty(at)
    for i in range(puffs):
        x = (i / (puffs - 1) - .5) * 1.9
        r = (.24 + .24 * (1 - abs(x))) * rnd.uniform(.85, 1.2)
        fuzz(ball(paint(color, 'soft'), (x * size, rnd.uniform(-.10, .10) * size, r * .5 * size), (r * size * 1.1, r * size * .7, r * size), e, detail=28), .05 * size, 900, .004)
    return e
