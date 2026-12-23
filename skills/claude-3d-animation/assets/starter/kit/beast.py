"""Four-legged characters. The same body plan becomes a dog, a cat, a horse, a bear or a sheep by its
numbers. Local +x is forward; `tall` is the height of the back in metres."""
import math

from mathutils import Matrix, Vector

from .clock import TAU
from .face import Face, Skull
from .figure import CAST, clamp01
from .parts import add_antlers, add_ears, add_hat, add_tail
from .shapes import PI, aim, ball, capsule, cylinder, empty, fuzz, ring, world
from .style import GLOSS, HAIR, STYLE, paint

# all in units of the back's height: length, girth, leg thickness, neck (forward, up), head radius, muzzle; then what is
# special: deep (height of the muzzle), blunt (muzzle in the coat's colour with a soft end), disc (a pig's nose), mane
KINDS = {
    'dog': dict(long=1.15, girth=.31, limb=.105, neck=(.12, .28), head=.34, muzzle=.75, ears='flop', tail='plume'),
    'cat': dict(long=1.20, girth=.25, limb=.075, neck=(.10, .24), head=.34, muzzle=.10, ears='point', tail='string'),
    'fox': dict(long=1.25, girth=.25, limb=.075, neck=(.14, .26), head=.32, muzzle=.90, ears='point', tail='bush'),
    'bear': dict(long=1.10, girth=.42, limb=.145, neck=(.16, .16), head=.36, muzzle=.55, ears='round', tail='stub'),
    'sheep': dict(long=1.00, girth=.42, limb=.065, neck=(.22, .20), head=.25, muzzle=.45, ears='flop', tail='stub'),
    'pig': dict(long=1.20, girth=.44, limb=.095, neck=(.16, .10), head=.34, muzzle=.30, ears='point', tail='curl', disc=True),
    'horse': dict(long=1.05, girth=.27, limb=.078, neck=(.27, .42), head=.21, muzzle=.95, ears='point', tail='fall', deep=.50, blunt=True, mane=True),
    'deer': dict(long=.95, girth=.22, limb=.058, neck=(.20, .40), head=.20, muzzle=.62, ears='long', tail='stub', deep=.40, blunt=True),
}


SPECIAL = dict(deep=.36, blunt=False, disc=False, mane=False)


class Beast:
    def __init__(self, name, kind='dog', tall=.45, coat='#a5673a', belly='#f1e3cd', points=None, collar=None, shaggy=1.0,
                 hat=None, hat_color='#c23b2e', antlers=False, **changes):
        """kind: dog cat fox bear sheep pig horse deer. points: colour of ears, feet and tail.
        Any number of the kind can be changed: Beast('Moss', 'dog', long=1.5, neck=(.1, .1)).
        eyes, eye, iris, nose, spread ... go to face.Face."""
        shape = {**SPECIAL, **KINDS[kind]}
        shape = {**shape, **{key: changes.pop(key) for key in list(changes) if key in shape}}
        self.name, self.k, self.shape = name, tall, shape
        k, points = tall, points or coat
        m = paint(coat, HAIR)
        self.length = shape['long'] * k
        self.stand = .60 * k            # where legs join the body
        self.root = empty()
        self.body = empty((-self.length * .36, 0, self.stand), self.root)     # turns about the hips, so it can sit
        L, g = self.length, shape['girth'] * k
        hairs = .10 * k * shaggy
        for at, r in (((L * .36, 0, .12 * k), (L * .54, g * .92, g * .95)), ((L * .68, 0, .17 * k), (L * .27, g * .94, g * 1.02)), ((L * .04, 0, .12 * k), (L * .25, g * .96, g * .98))):
            fuzz(ball(m, at, r, self.body, detail=30), hairs, 4500, .003)
        fuzz(ball(paint(belly, HAIR), (L * .86, 0, .10 * k), (L * .11, g * .56, g * .70), self.body, detail=26, lump=.2), hairs, 1400, .003)
        if kind == 'sheep':
            for i in range(46):         # wool in clumps
                a, q = i * 2.399, (i + .5) / 46
                r = math.sqrt(1 - (2 * q - 1) ** 2)
                fuzz(ball(m, (L * .36 + L * .52 * (2 * q - 1), g * 1.02 * r * math.cos(a), .12 * k + g * 1.02 * r * math.sin(a)), g * .30, self.body, detail=14), .05 * k, 260, .003, .9)
        nx, nz = shape['neck'][0] * k, shape['neck'][1] * k
        self.neck_at = Vector((L * .78, 0, .24 * k))
        self.neck = empty(self.neck_at, self.body)
        n = capsule(m, g * .62, g * .44, max(.02, math.hypot(nx, nz)), self.neck)
        aim(n, (0, 0, 0), (nx, 0, nz)), fuzz(n, hairs * .8, 2200, .003)
        if shape['mane']:
            self._mane(paint(points, HAIR), g, nx, nz, hairs)
        if collar:
            mid = Vector((nx, 0, nz)) * .55
            ring(paint(collar), mid, g * .56, .045 * k, self.neck, (0, math.atan2(nx, nz), 0))
            ball(paint('#d8b04a', 'metal'), mid + Vector((g * .60, 0, -.06 * k)), .05 * k, self.neck, detail=14)
        self._head(shape, m, coat, belly, k, nx, nz, changes)
        self.ears = add_ears(self, shape['ears'], points)
        if antlers:
            add_antlers(self, size=1.5)
        add_hat(self, hat, hat_color, belly)
        self.tail_at = Vector((-L * .16, 0, .24 * k))
        self.tail = add_tail(self, shape['tail'], points if shape['tail'] != 'string' else coat, 1.4 if shape['tail'] != 'stub' else 1.2)
        r = shape['limb'] * k
        self.leg_length = self.stand + .02 * k
        self.legs = [capsule(m, r * (1.15 if i < 2 else 1.40), r * .82, self.leg_length, self.root) for i in range(4)]
        for leg in self.legs:
            fuzz(leg, hairs * .35, 900, .003)
        self.paws = [ball(paint(points if points != coat else belly, HAIR), (0, 0, 0), (r * 1.45, r * 1.12, r * .85), self.root, detail=18) for _ in range(4)]
        self.paw_z = r * .82
        CAST.append(self)

    def _mane(self, m, g, nx, nz, hairs):
        n, up = 9, Vector((-nz, 0, nx)).normalized()        # along the back of the neck, lying to one side
        for i in range(n):
            q = i / (n - 1)
            at = Vector((nx, 0, nz)) * (-.05 + 1.20 * q) + up * g * (.60 - .10 * q)
            fuzz(ball(m, at + Vector((0, -.12 * g, 0)), (g * .20, g * .24, g * .36), self.neck, (.5, -.35, 0), 16), hairs, 500, .003)

    def _head(self, shape, m, coat, belly, k, nx, nz, face):
        self.neck_end = Vector((nx, 0, nz))
        self.head = empty(self.neck_end, self.neck)
        R = shape['head'] * k
        self.skull = Skull((.15 * R, 0, .35 * R), (1.0 * R, .98 * R, .94 * R))
        fuzz(ball(m, self.skull.c, self.skull.r, self.head, detail=36, lump=.2), .055 * k, 6000, .0026)
        long, blunt = shape['muzzle'], shape['blunt']
        r = ((.40 + .55 * long) * R, .52 * R, shape['deep'] * R)
        snout = Skull(self.skull.c + Vector((.62 * R + .25 * long * R, 0, -.28 * R - .12 * long * R * blunt)), r)
        fuzz(ball(m if blunt else paint(belly, HAIR), snout.c, r, self.head, detail=26, lump=.15), .025 * k, 1500, .0024)
        if blunt:
            snout = Skull(snout.c + Vector((r[0] * .62, 0, -.03 * R)), (.42 * R, .47 * R, r[2] * .92))
            fuzz(ball(paint(belly, HAIR), snout.c, snout.r, self.head, detail=26, lump=.1), .016 * k, 700, .0024)
        if shape['disc']:
            front = snout.c + Vector((r[0] * .96, 0, .06 * R))
            cylinder(paint(face.pop('nose', belly), 'skin'), front, .27 * R, .16 * R, self.head, (0, PI / 2, 0), .05 * R)
            for side in (-1, 1):
                ball(paint('#5a3330', 'skin'), front + Vector((.085 * R, side * .10 * R, 0)), (.02 * R, .045 * R, .07 * R), self.head, detail=12)
            face = {'nose': None, **face}
        self.face = Face(self.head, self.skull, snout, **{'hair': belly, 'skin': coat, 'nose': '#241a1a', 'blush': None, 'spread': .46, 'eye_up': .22, 'eye': 1.15, 'brows': .8, **face})
        self.mouth_at = snout.c + Vector((snout.r[0] * .85, 0, -snout.r[2] * .45))

    def pose(self, at=(0, 0, 0), yaw=0.0, distance=None, stride=None, sit=0.0, crouch=0.0, pitch=0.0, head=(0, 0, 0), stretch=0.0,
             ears=(0, 0), tail=0.0, paws=(None, None), hop=0.0):
        """distance: metres walked so far, for legs that never slide (None stands still). sit, crouch: 0..1.
        pitch > 0 lifts the front. head=(turn, nod down, tilt). paws: world points for the front feet
        (on a sill, a parcel). hop lifts the whole animal."""
        k, L = self.k, self.length
        stride = stride or 1.15 * k
        walking = distance is not None
        ph, bob = (distance or 0) / stride * TAU, .05 * k if walking else 0
        self.root.location, self.root.rotation_euler = Vector(at) + Vector((0, 0, hop)), (0, 0, yaw)
        self.body.location = (-L * .36, 0, self.stand - .26 * k * sit - .22 * k * crouch + bob * abs(math.sin(ph)))
        self.body.rotation_euler = (.03 * walking * math.sin(ph), -.78 * sit + .04 * walking * math.sin(ph) - pitch, 0)
        self.neck.location = self.neck_at + Vector((.20 * k * stretch, 0, 0))
        self.neck.rotation_euler = (0, .74 * sit + pitch * .8 + .5 * stretch, 0)
        self.head.rotation_euler = (head[2], head[1] + .05 * walking * math.sin(ph + .6) - .4 * stretch, head[0])
        if self.tail:
            self.tail(tail)
        for i, e in enumerate(self.ears):
            e.rotation_euler = ((1 if i else -1) * (ears[i] * (1.9 if self.shape['ears'] == 'flop' else .5) + .10 * walking * abs(math.sin(ph))), 0, 0)
        turned = Matrix.LocRotScale(self.body.location, self.body.rotation_euler, None)
        inverse = world(self.root).inverted()
        wide = self.shape['girth'] * k * .58
        self.feet = []
        for i in range(4):
            front, s = i < 2, 1 if i % 2 else -1
            hip = turned @ Vector((L * (.70 if front else .06), s * wide, .02 * k))
            foot = Vector((L * (.34 if front else -.32) + (.10 * k * sit if not front else -.04 * k * sit), s * wide, self.paw_z))
            planted = True
            if walking:
                u = (distance / stride + (.5 if i in (1, 2) else 0)) % 1
                planted = u < .5
                if planted:
                    foot.x += stride / 4 - stride * u
                else:
                    q = (u - .5) * 2
                    foot.x += -stride / 4 + stride / 2 * q * q * (3 - 2 * q)
                    foot.z += .16 * k * math.sin(math.pi * q)
            if front and paws[i] is not None:
                foot, planted = inverse @ Vector(paws[i]), False
            self.feet.append((foot, planted and not hop))
            aim(self.legs[i], hip, foot)
            self.legs[i].scale = (1, 1, max(.3, (foot - hip).length / self.leg_length))
            self.paws[i].location = foot

    def mouth(self):
        """Where something held in the mouth goes."""
        return world(self.head) @ self.mouth_at

    def eyeline(self):
        return world(self.head) @ self.skull.c

    def outline(self):
        m, s = world(self.head), self.skull
        around = [Vector((s.r.x, 0, 0)), Vector((0, s.r.y, 0)), Vector((0, -s.r.y, 0)), Vector((0, 0, s.r.z)), Vector((0, 0, -s.r.z))]
        return [m @ (s.c + p) for p in around], [world(self.body) @ Vector((self.length * q, 0, .1 * self.k)) for q in (.05, .7)]
