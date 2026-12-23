"""Faces that swap like printed face plates: every mouth and lid is its own part, one shown at a time."""
import math

from mathutils import Euler, Matrix, Vector

from .clock import TAU
from .shapes import PI, ball, box, empty, hide, put, ring, surface, tube
from .style import CLOTH, GLOSS, HAIR, SKIN, STYLE, paint

EYES = ('open', 'wide', 'shut', 'happy')
MOUTHS = ('smile', 'flat', 'worry', 'grin', 'laugh', 'oh', 'oo')


class Skull:
    """A head to put features on. az is the angle to the figure's left, el the angle up, both radians.
    kind 'ball' (any three radii) or 'block' (a box with a flat front)."""

    def __init__(self, centre, radii, kind='ball'):
        self.c, self.r, self.kind = Vector(centre), Vector(radii), kind
        self.R = (self.r.y + self.r.z) / 2

    def at(self, az, el, off=0.0):
        if self.kind == 'block':
            if el > .7:             # on the lid
                return self.c + Vector((math.cos(az) * self.r.x * .6, math.sin(az) * self.r.y * .6, self.r.z + off))
            if abs(az) > 1.2:       # on a side
                return self.c + Vector((-.1 * self.r.x, math.copysign(self.r.y + off, az), el * self.r.z))
            return self.c + Vector((self.r.x + off, az * self.r.y * 1.05, el * self.r.z * 1.05))
        d = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
        return self.c + Vector((d.x * self.r.x, d.y * self.r.y, d.z * self.r.z)) + d * off

    def stick(self, o, az, el, off=0.0, roll=0.0):
        """Press an object onto the skin; its x axis points straight out of the face."""
        o.location = self.at(az, el, off)
        o.rotation_euler = (roll, 0, 0) if self.kind == 'block' else (roll, -el, az)


class Face:
    def __init__(self, head, skull, muzzle=None, hair='#5a3a22', skin='#e8b48f', eyes='bead', eye=1.0,
                 iris='#1a1210', spread=.37, eye_up=.05, mouth_up=-.47, nose='#d97a5f', nose_size=1.0,
                 blush='#e0806a', brows=1.0, teeth=True, glasses=None, line='#3a1512'):
        self.skull, self.eye, self.spread, self.up = skull, eye, spread, eye_up
        self.lip = muzzle or skull
        # the mouth keeps its size in metres when it moves from a big head to a small muzzle
        self.k = min(1.9, skull.R / self.lip.R * (.80 if muzzle else 1))
        self.el = -.42 if muzzle else mouth_up
        self.head, self.line = head, paint(line, GLOSS if STYLE.name != 'paper' else CLOTH)
        self._eyes(eyes, iris, skin)
        self._cheeks(blush, hair, brows)
        self._nose(nose, nose_size, muzzle)
        self._mouths(teeth)
        if glasses:
            self._glasses(glasses)
        self.set()

    # ----- parts
    def _eyes(self, kind, iris, skin):
        R, e_ = self.skull.R, self.eye
        dark, shine = paint(iris, GLOSS), paint('#ffffff', GLOSS, glow=2.5)
        self.balls, self.pupils, self.shut, self.happy = [], [], [], []
        for side in (-1, 1):
            e = empty((0, 0, 0), self.head)
            if kind == 'white':     # a white ball with a pupil that moves over it
                ball(paint('#f6f3ec', GLOSS), (0, 0, 0), (.09 * R, .17 * R * e_, .19 * R * e_), e, detail=28)
                p = empty((0, 0, 0), e)
                ball(dark, (.072 * R, 0, 0), (.030 * R, .078 * R * e_, .086 * R * e_), p, detail=22)
                ball(shine, (.100 * R, .024 * R * e_, .030 * R * e_), .017 * R * e_, p, detail=10)
                self.pupils.append(p)
            elif kind == 'dot':     # a flat disc: cut paper, painted wood
                ball(dark, (0, 0, 0), (.012 * R, .085 * R * e_, .115 * R * e_), e, detail=24)
                ball(shine, (.010 * R, .026 * R * e_, .042 * R * e_), (.006 * R, .022 * R * e_, .026 * R * e_), e, detail=12)
            else:                   # 'bead': a shiny black bead
                ball(dark, (0, 0, 0), (.05 * R, .088 * R * e_, .122 * R * e_), e, detail=24)
                ball(shine, (.042 * R, .028 * R * e_, .05 * R * e_), .021 * R * e_, e, detail=10)
                ball(shine, (.044 * R, -.030 * R * e_, -.045 * R * e_), .010 * R * e_, e, detail=8)
            self.balls.append(e)
            for parts, sign in ((self.shut, -1), (self.happy, 1)):
                w = .13 * e_ * (1.25 if kind == 'white' else 1)
                points = [self.skull.at(side * self.spread + a * w, self.up + sign * (.055 - .11 * a * a) * e_, .006 * R)
                          for a in [i / 6 - 1 for i in range(13)]]
                parts.append([tube(self.line, points, .021 * R, self.head)])

    def _cheeks(self, blush, hair, brows):
        R, s = self.skull.R, self.skull
        self.brows = []
        for side in (-1, 1):
            if blush:
                s.stick(ball(paint(blush, SKIN), (0, 0, 0), (.020 * R, .15 * R, .105 * R), self.head),
                        side * .66, -.27, -.010 * R)
            if brows:
                b = ball(paint(hair, HAIR), (0, 0, 0), (.034 * R, .16 * R * brows, .036 * R * brows ** .5), self.head, detail=20)
                self.brows.append(b)

    def _nose(self, color, size, muzzle):
        if not color:
            return
        R, k = self.skull.R, size
        if muzzle:
            at = muzzle.at(0, .42, .01 * R)
            ball(paint(color, GLOSS), at, (.12 * R * k, .15 * R * k, .11 * R * k), self.head, detail=22)
        else:
            ball(paint(color, SKIN), self.skull.at(0, -.13, .035 * R), (.115 * R * k, .12 * R * k, .105 * R * k), self.head)

    def _patch(self, m, w, top, bottom, off):
        R, s, k = self.skull.R, self.lip, self.k
        at = lambda u, v: s.at((u * 2 - 1) * w * k, self.el + (top(u * 2 - 1) + (bottom(u * 2 - 1) - top(u * 2 - 1)) * v) * k, off * R)
        return surface(m, at, 20, 8, parent=self.head)

    def _curve(self, points, r=.021, closed=False):
        R = self.skull.R
        return tube(self.line, [self.lip.at(a * self.k, self.el + b * self.k, .006 * R) for a, b in points], r * R, self.head, closed)

    def _mouths(self, teeth):
        R = self.skull.R
        dark, tongue, white = paint('#5c1512', SKIN), paint('#e0706a', SKIN), paint('#f4f1ea', GLOSS)
        arc = lambda w, c, d=0: [(a * w, c * a * a + d) for a in [i / 8 - 1 for i in range(17)]]
        self.mouths = {'smile': [self._curve(arc(.30, .11, -.03))], 'flat': [self._curve(arc(.13, -.015))],
                       'worry': [self._curve(arc(.17, -.07))]}

        def big(w, h, c):
            top = lambda a: .07 + c * a * a
            low = lambda a: .07 + c - (h + c) * math.sqrt(max(0, 1 - a * a))
            around = [(a * w, top(a)) for a in [i / 10 - 1 for i in range(21)]] + [(a * w, low(a)) for a in [1 - i / 10 for i in range(1, 20)]]
            parts = [self._patch(dark, w, top, low, .008), self._curve(around, .017, True)]
            parts.append(self._patch(tongue, w * .62, lambda a: .07 + c - (h + c) * (.62 - .12 * a * a),
                                     lambda a: .07 + c - (h + c) * .93 * math.sqrt(max(0, 1 - .36 * a * a)), .014))
            if teeth:
                parts.append(self._patch(white, w * .80, lambda a: top(a * .8) - .005, lambda a: top(a * .8) - .055, .016))
            return parts

        self.mouths['laugh'], self.mouths['grin'] = big(.31, .25, .07), big(.27, .13, .06)
        for name, ry, rz in (('oh', .085, .115), ('oo', .05, .055)):
            o = ball(dark, (0, 0, 0), (.03 * R, ry * R, rz * R), self.head, detail=24)
            self.lip.stick(o, 0, self.el, -.008 * R)
            self.mouths[name] = [o, self._curve([(ry * math.cos(a), rz * math.sin(a)) for a in [i * TAU / 24 for i in range(24)]], .018, True)]

    def _glasses(self, color):
        R, s, m = self.skull.R, self.skull, paint(color, 'metal')
        for side in (-1, 1):
            o = empty((0, 0, 0), self.head)
            s.stick(o, side * self.spread * 1.02, self.up - .01, .10 * R)
            ring(m, (0, 0, 0), .235 * R * self.eye ** .5, .018 * R, o, (0, PI / 2, 0))
            tube(m, [s.at(side * (.60 + i * .22), self.up + .02, .07 * R) for i in range(5)], .013 * R, self.head)
        tube(m, [s.at(a * .13, self.up + .05 - .05 * a * a, .12 * R) for a in (-1, -.5, 0, .5, 1)], .016 * R, self.head)

    # ----- acting
    def set(self, eyes='open', mouth='smile', brow=0.0, slant=0.0, look=(0, 0)):
        """brow lifts both brows. slant > 0 raises the inner ends (worry, pleading), < 0 lowers them
        (effort, anger). look=(to the figure's left, up), each -1..1."""
        if eyes not in EYES or mouth not in MOUTHS:
            raise ValueError(f'face: eyes {eyes!r} / mouth {mouth!r}; use {EYES} and {MOUTHS}')
        s, R = self.skull, self.skull.R
        for i, side in enumerate((-1, 1)):
            for part in [x for c in self.balls[i].children for x in [c, *c.children]]:
                hide(part, eyes not in ('open', 'wide'))
            hide(self.shut[i], eyes != 'shut')
            hide(self.happy[i], eyes != 'happy')
            big = 1.17 if eyes == 'wide' else 1
            self.balls[i].scale = (1, big, big)
            if self.pupils:
                s.stick(self.balls[i], side * self.spread, self.up)
                self.pupils[i].location = (0, look[0] * .055 * R * self.eye, look[1] * .060 * R * self.eye)
            else:
                s.stick(self.balls[i], side * self.spread + look[0] * .12, self.up + look[1] * .10)
            if self.brows:
                s.stick(self.brows[i], side * (self.spread + .01), self.up + .285 * self.eye ** .5 + brow * .10,
                        .012 * R, -side * slant * .45)
        for name, parts in self.mouths.items():
            hide(parts, name != mouth)
