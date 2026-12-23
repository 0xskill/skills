"""Ears, hair, hats and tails. They work on anything with .head, .skull, .body and a height .k, so
two-legged and four-legged characters share them. Add your own the same way."""
import math

from mathutils import Vector

from .shapes import PI, ball, bend, cone, cylinder, empty, fuzz, lathe, plate, ring, smooth_line, surface, tube
from .style import HAIR, STYLE, glass, paint


# ---------- ears ----------
def add_ears(who, kind, color, inside='#e6a39a', size=1.0):
    """Returns two joints (right, left) that pose() turns."""
    if not kind:
        return []
    R, s, out = who.skull.R * size, who.skull, []
    outer, inner = paint(color, HAIR), paint(inside, 'skin')
    az, el = {'round': (1.75, .82), 'point': (1.65, .95), 'long': (1.7, 1.20), 'flop': (1.62, .72), 'horn': (1.65, .85), 'antenna': (1.6, 1.15)}[kind]
    for side in (-1, 1):
        e = empty(s.at(side * az, el, -.05 * R), who.head)
        if kind == 'round':       # mouse, bear
            fuzz(ball(outer, (0, side * .22 * R, .26 * R), (.10 * R, .44 * R, .44 * R), e, detail=30), .012 * who.k, 700, .0024)
            ball(inner, (.055 * R, side * .22 * R, .26 * R), (.07 * R, .32 * R, .32 * R), e, detail=26)
        elif kind == 'point':     # cat, fox
            fuzz(cone(outer, (0, side * .05 * R, -.05 * R), .34 * R, .02 * R, .66 * R, e, (-side * .22, 0, 0), 20), .012 * who.k, 700, .0024).scale = (.45, 1, 1)
            cone(inner, (.09 * R, side * .06 * R, .02 * R), .21 * R, .01 * R, .44 * R, e, (-side * .22, 0, 0), 16).scale = (.35, 1, 1)
        elif kind == 'long':      # rabbit, donkey
            fuzz(ball(outer, (0, side * .10 * R, .62 * R), (.12 * R, .21 * R, .74 * R), e, (-side * .12, 0, 0), 26), .010 * who.k, 800, .0024)
            ball(inner, (.08 * R, side * .10 * R, .64 * R), (.07 * R, .13 * R, .58 * R), e, (-side * .12, 0, 0), 22)
        elif kind == 'flop':      # dog, sheep
            fuzz(ball(outer, (-.05 * R, side * .22 * R, -.36 * R), (.26 * R, .16 * R, .56 * R), e, (side * .18, 0, 0), 24), .022 * who.k, 1300, .003)
        elif kind == 'horn':
            tube(paint('#e9dcc0', 'hard'), smooth_line([(0, 0, 0), (-.05 * R, side * .22 * R, .20 * R), (-.02 * R, side * .26 * R, .46 * R), (.12 * R, side * .16 * R, .66 * R)]), .11 * R, e, taper=(1, .25))
        else:                     # antenna
            tube(paint('#2b2b33', 'hard'), smooth_line([(0, 0, 0), (0, side * .10 * R, .40 * R), (.10 * R, side * .26 * R, .74 * R)]), .025 * R, e)
            ball(outer, (.10 * R, side * .26 * R, .78 * R), .11 * R, e, detail=16)
        out.append(e)
    return out


def add_antlers(who, color='#b98a57', size=1.0):
    R, s, m = who.skull.R * size, who.skull, paint(color, 'hard')
    for side in (-1, 1):
        e = empty(s.at(side * 1.7, 1.15, -.04 * R), who.head)
        tube(m, smooth_line([(0, 0, 0), (-.10 * R, side * .25 * R, .45 * R), (-.05 * R, side * .55 * R, .85 * R), (.10 * R, side * .60 * R, 1.25 * R)]), .075 * R, e, taper=(1, .5))
        for a, b in (((-.09 * R, side * .30 * R, .52 * R), (.22 * R, side * .34 * R, .80 * R)), ((-.04 * R, side * .54 * R, .86 * R), (-.20 * R, side * .80 * R, 1.12 * R))):
            tube(m, [a, b], .055 * R, e, taper=(1, .5))


# ---------- hair ----------
def add_hair(who, kind, color):
    if not kind:
        return
    R, k, c, m = who.skull.R, who.k, who.skull.c, paint(color, HAIR)
    clear = (c, 1.03 * R)
    lump = lambda at, r, length=.030, n=600: fuzz(ball(m, c + Vector(at) * R, r if isinstance(r, float) else tuple(v for v in r), who.head, detail=22), length * k, n, .0032, .6, bare=clear)
    if kind == 'spikes':
        for i in range(19):
            az, el = 1.2 + i * 2.399, .30 + 1.20 * (i + .5) / 19
            if math.cos(az) > .5 and el < .75:
                continue
            o = cone(m, who.skull.at(az, el, -.10 * R), .20 * R, .01 * R, .52 * R, who.head, sides=12)
            o.rotation_euler = (who.skull.at(az, el, R) - who.skull.at(az, el)).to_track_quat('Z', 'Y').to_euler()
        return
    if kind == 'mop':
        for i in range(44):
            az, el = .4 + i * 2.399, math.asin(-.45 + 1.44 * (i + .5) / 44)
            if math.cos(az) > (.25 if el < .35 else .75) and el < .80:       # the face stays free
                continue
            fuzz(ball(m, who.skull.at(az, el, .04 * R), .27 * R, who.head, detail=16), .026 * k, 320, .0032, .8, bare=clear)
        return
    # a cap of hair with a hairline that stays off the face
    rx, ry, rz = who.skull.r
    fuzz(ball(m, c + Vector((-.14, 0, .13)) * R, (1.0 * rx, 1.05 * ry, 1.0 * rz), who.head, detail=40), .028 * k, 5200, .0032, .3, bare=clear)
    fuzz(ball(m, c + Vector((-.26, 0, -.18)) * R, (.84 * rx, .97 * ry, .82 * rz), who.head, detail=36), .024 * k, 3600, .0032, .3, bare=clear)
    if kind == 'short':
        for y, x, r in ((-.42, .50, .20), (-.05, .60, .24), (.34, .54, .21), (.1, .1, .28)):
            lump((x, y, .80 if x > .3 else 1.05), (r * R, r * R * 1.2, r * R * .8))
    elif kind == 'bun':
        lump((-.45, 0, 1.08), .40 * R, .025, 1500)
    elif kind == 'long':
        for side in (-1, 1):
            for x, z, r in ((-.10, -.35, .36), (-.14, -.80, .34), (-.10, -1.20, .28)):
                lump((x, side * .92, z), (r * R * .8, r * R * .7, r * R * 1.1), .024, 700)
        lump((-.62, 0, -.75), (.40 * R, .74 * R, .74 * R), .024, 1800)
        lump((.52, -.30, .74), (.26 * R, .34 * R, .18 * R)), lump((.52, .34, .74), (.26 * R, .30 * R, .18 * R))
    else:
        raise ValueError(f'unknown hair {kind!r}')


# ---------- hats ----------
def add_hat(who, kind, color, trim):
    """Returns the joint at the top of the hat (a pompom, a tip) or None."""
    if not kind:
        return None
    R, k, m, t = who.skull.R, who.k, paint(color), paint(trim)
    rx, ry, rz = who.skull.r
    h = empty((0, 0, who.skull.c.z + .52 * rz), who.head, (0, -.16, 0))
    if kind == 'beanie':
        fuzz(ball(m, (-.03 * R, 0, .02 * R), (.93 * rx, .93 * ry, .74 * R), h, detail=40), .014 * k, 5000, .0026)
        fuzz(ring(t, (-.02 * R, 0, .02 * R), .88 * ry, .155 * R, h), .012 * k, 3500, .0026)
        top = empty((-.03 * R, 0, .74 * R), h)
        fuzz(ball(t, (0, 0, .20 * R), .28 * R, top, detail=20), .03 * k, 2200, .003)
        return top
    if kind == 'cap':
        ball(m, (-.04 * R, 0, .02 * R), (.96 * rx, .97 * ry, .60 * R), h, detail=36)
        ball(m, (.86 * rx, 0, .06 * R), (.52 * R, .62 * ry, .055 * R), h, (0, .10, 0), 28)
        ball(t, (-.04 * R, 0, .62 * R), .07 * R, h, detail=12)
    elif kind == 'top':
        cylinder(m, (-.05 * R, 0, .10 * R), 1.18 * ry, .07 * R, h, bevel=.02 * R)
        lathe(m, [(0, .1 * R), (.74 * ry, .12 * R), (.70 * ry, .60 * R), (.78 * ry, 1.22 * R), (.74 * ry, 1.26 * R), (0, 1.26 * R)], (-.05 * R, 0, 0), h)
        lathe(t, [(.75 * ry, .17 * R), (.735 * ry, .36 * R)], (-.05 * R, 0, 0), h)
    elif kind == 'cone':
        cone(m, (-.05 * R, 0, .02 * R), .90 * ry, .03 * R, 1.75 * R, h)
        ring(t, (-.05 * R, 0, .05 * R), .88 * ry, .09 * R, h)
        top = empty((-.05 * R, 0, 1.75 * R), h)
        ball(t, (0, 0, .04 * R), .14 * R, top, detail=16)
        return top
    elif kind == 'straw':
        lathe(m, [(0, .52 * R), (.45 * ry, .50 * R), (.72 * ry, .30 * R), (.80 * ry, .06 * R), (1.62 * ry, -.02 * R), (1.60 * ry, -.06 * R), (.80 * ry, 0)], (-.05 * R, 0, .10 * R), h)
        lathe(t, [(.825 * ry, .08 * R), (.77 * ry, .26 * R)], (-.05 * R, 0, .10 * R), h)
    elif kind == 'hood':
        def shell(u, v):
            a, e = .78 + (2 * PI - 1.56) * u, -.95 + 2.45 * v
            return who.skull.at(a, e, .14 * R) + Vector((-.02 * R, 0, .10 * R * max(0, v)))
        fuzz(surface(m, shell, 40, 20, parent=who.head), .012 * k, 4000, .0026)
        fuzz(tube(t, [who.skull.at(math.copysign(.80 * min(1, abs(math.sin(a)) * 1.15), math.sin(a)) if abs(math.sin(a)) > .01 else 0, .12 + 1.02 * math.cos(a), .15 * R) for a in [i * 2 * PI / 30 for i in range(30)]], .10 * R, who.head, True), .012 * k, 2000, .0026)
    elif kind == 'helmet':        # a clear bubble on a collar: divers, astronauts
        c = who.skull.c
        ball(glass(), c + Vector((.02 * R, 0, .02 * R)), 1.42 * max(rx, ry, rz), who.head, detail=48)
        ring(m, (0, 0, c.z - 1.12 * R), .92 * R, .17 * R, who.head)
        for side in (-1, 1):
            cylinder(t, c + Vector((-.05 * R, side * 1.34 * ry, .0)), .26 * R, .16 * R, who.head, (-side * PI / 2, 0, 0), .03 * R)
    else:
        raise ValueError(f'unknown hat {kind!r}')
    return None


# ---------- tails ----------
def add_tail(who, kind, color, length=1.0):
    """Returns move(swing) with swing -1..1; swing it a little late, after the body."""
    if not kind:
        return None
    k, low = who.k * length, getattr(who, 'tail_at', None)
    if low is None:
        z = who.hem + (who.rise - who.hem) * .22
        low = Vector((-who.wide(z) * .92, 0, z))
    if kind == 'string':          # mouse, rat, lion
        n, base = 14, low
        path = lambda s: [base + Vector((-.50 * k * q, .20 * k * s * math.sin(q * 3.4), -.10 * k * math.sin(q * 2.2) + .26 * k * q ** 3)) for q in [i / (n - 1) for i in range(n)]]
        o = tube(paint(color, 'skin'), path(0), .021 * k, who.body, taper=(1, .30))
        return lambda s: bend(o, path(s))
    if kind == 'curl':            # pig
        tube(paint(color, 'skin'), smooth_line([(.02 * k, 0, 0), (-.05 * k, 0, .03 * k), (-.08 * k, .05 * k, .07 * k), (-.10 * k, 0, .11 * k), (-.12 * k, -.045 * k, .06 * k), (-.15 * k, 0, .05 * k)]), .016 * k, who.body, at=low, taper=(1, .5))
        return lambda s: None
    joint = empty(low, who.body)
    m = paint(color, HAIR)
    if kind == 'bush':            # fox, squirrel
        fuzz(ball(m, (-.17 * k, 0, .06 * k), (.20 * k, .080 * k, .085 * k), joint, (0, .55, 0), 26), .05 * k, 2600, .003)
        fuzz(ball(paint('#f3ead9', HAIR), (-.30 * k, 0, .145 * k), (.085 * k, .058 * k, .060 * k), joint, (0, .55, 0), 20), .04 * k, 900, .003)
    elif kind == 'stub':          # rabbit, bear, sheep
        fuzz(ball(m, (-.03 * k, 0, .02 * k), .055 * k, joint, detail=18), .022 * k, 900, .003)
    elif kind == 'thick':         # dragon, dinosaur, crocodile
        tube(m, smooth_line([(.04 * k, 0, 0), (-.12 * k, 0, -.09 * k), (-.30 * k, 0, -.13 * k), (-.50 * k, 0, -.08 * k)]), .10 * k, joint, taper=(1, .12))
    elif kind == 'fall':          # horse: hangs down in locks
        for i, (dy, dx) in enumerate(((0, 0), (.035, .03), (-.035, .03), (0, .06))):
            tube(m, smooth_line([(.03 * k, 0, 0), (-.10 * k, dy * k, .02 * k), (-(.17 - dx) * k, 1.4 * dy * k, -.18 * k), (-(.14 - dx) * k, dy * k, -(.46 - .03 * i) * k)]), .045 * k, joint, taper=(1, .25))
    elif kind == 'plume':         # dog, cat
        fuzz(tube_or_ball(m, k, joint), .06 * k, 1500, .003)
    else:
        raise ValueError(f'unknown tail {kind!r}')
    return lambda s: setattr(joint, 'rotation_euler', (0, 0, .75 * s))


def tube_or_ball(m, k, joint):
    return ball(m, (-.06 * k, 0, .10 * k), (.05 * k, .05 * k, .15 * k), joint, (0, -.5, 0), 18)
