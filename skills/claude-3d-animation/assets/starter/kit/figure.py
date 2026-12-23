"""Two-legged characters with real joints. Local +x is forward, `tall` is the height in metres.
The numbers below decide who it is: change the proportions first, the colours second."""
import math

from mathutils import Matrix, Vector

from .clock import TAU
from .face import Face, Skull
from .parts import add_ears, add_hair, add_hat, add_tail
from .shapes import PI, aim, ball, box, capsule, empty, fuzz, heart, hide, lathe, plate, ring, surface, tube, world
from .style import CLOTH, GLOSS, HARD, SKIN, STYLE, paint

# (height up the body 0..1, radius as a share of `girth`)
BODIES = {
    'coat': ((0, .90), (.012, 1.0), (.05, 1.0), (.15, .96), (.40, .77), (.66, .66), (.82, .57), (.95, .45), (1, .26)),
    'pear': ((0, .50), (.05, .80), (.20, 1.0), (.42, .97), (.65, .78), (.85, .56), (.96, .40), (1, .24)),
    'barrel': ((0, .60), (.04, .84), (.22, 1.0), (.55, 1.03), (.80, .90), (.93, .62), (1, .30)),
    'slim': ((0, .46), (.04, .62), (.30, .64), (.55, .58), (.80, .66), (.93, .50), (1, .26)),
    'block': ((0, .96), (.02, 1.0), (.90, .92), (.97, .86), (1, .40)),
}
HEADS = {'ball': (1, 1, .97), 'egg': (.94, .90, 1.14), 'wide': (.96, 1.13, .90), 'block': (.86, .95, .92)}
CAST, MISSES = [], []


def reach(a, target, l1, l2, pole):
    """Two bones of fixed length from a to target: the joint, the end, and how far short it fell."""
    a, target = Vector(a), Vector(target)
    d, longest = target - a, (l1 + l2) * .998
    short = max(0.0, d.length - longest)
    if short:
        target = a + d * (longest / d.length)
        d = target - a
    length = max(d.length, abs(l1 - l2) + 1e-3)
    u = d.normalized()
    x = (l1 * l1 - l2 * l2 + length * length) / (2 * length)
    p = Vector(pole)
    p -= u * p.dot(u)
    p = p.normalized() if p.length > 1e-4 else Vector((0, 0, 1))
    return a + u * x + p * math.sqrt(max(0, l1 * l1 - x * x)), target, short


class Figure:
    def __init__(self, name, tall=1.2, body='coat', girth=.19, legs=.36, head=.17, head_shape='ball', arms=1.0,
                 limb=1.0, stoop=0.0,
                 coat='#2f6b4f', trim='#d9a441', skin='#e8b48f', trousers='#28324a', shoes='#4a2f22', gloves=None,
                 hair='short', hair_color='#5a3a22', hat=None, hat_color=None, ears=None, ear_inside='#e6a39a',
                 tail=None, tail_color=None, muzzle=0.0, muzzle_color=None, beard=False, moustache=False,
                 extras=(), fur=None, **face):
        """body: coat pear barrel slim block. head_shape: ball egg wide block. hair: None short mop bun long
        spikes. hat: None beanie cap top cone hood helmet straw. ears: None round point long flop horn antenna.
        tail: None string bush stub thick. extras: buttons apron belt scarf bow backpack cape pockets heart.
        muzzle: 0 for people, .5 to 1 for animals. fur: colour of an animal's skin, used for head, hands, ears.
        Everything else (eyes, eye, iris, nose, glasses, blush, brows, spread ...) goes to face.Face."""
        self.name, self.k, self.stoop = name, tall, stoop
        k = tall
        skin = fur or skin
        self.colors = dict(coat=coat, trim=trim, skin=skin, hair=hair_color)
        self.R = R = head * k
        self.hip_z = legs * k
        self.leg = (self.hip_z - .075 * k) * .52
        neck_z = k - 1.82 * R * HEADS[head_shape][2]
        self.girth, self.limb = girth * k, limb
        self.root = empty()
        self.body = empty((0, 0, self.hip_z), self.root)
        self._torso(BODIES[body], coat, trim, neck_z - self.hip_z, 4 if body == 'block' else 40, extras, body)
        self.neck = empty((0, 0, neck_z - self.hip_z), self.body)
        self._head(HEADS[head_shape], head_shape, skin, fur, muzzle, muzzle_color, face, hair_color)
        self.ears = add_ears(self, ears, skin, ear_inside)
        add_hair(self, hair, hair_color)
        self.top = add_hat(self, hat, hat_color or trim, trim)
        if beard:
            b = ball(paint(hair_color, 'hair'), self.skull.c + Vector((.10, 0, -.46)) * R, (.80 * R, .92 * R, .62 * R), self.head, detail=40)
            fuzz(b, .018 * k, 5000, .003, .5, bare=(self.skull.c, 1.0 * R))
        if moustache:
            for side in (-1, 1):
                b = ball(paint(hair_color, 'hair'), (0, 0, 0), (.09 * R, .24 * R, .085 * R), self.head, detail=20)
                self.face.lip.stick(b, side * .20 * self.face.k, self.face.el + .20 * self.face.k, .02 * R, side * -.35)
        self.tail = add_tail(self, tail, tail_color or skin)
        self._limbs(coat, trim, trousers, shoes, gloves or skin, arms)
        self._extras(extras, coat, trim)
        CAST.append(self)

    # ----- building
    def _torso(self, profile, coat, trim, rise, sides, extras, kind):
        k = self.k
        hem = -.24 * self.hip_z if kind == 'coat' else -.06 * k
        self.hem, self.rise = hem, rise
        self.profile = [(hem + (rise - hem) * u, r * self.girth) for u, r in profile]
        points = [(0, hem)] + [(r * (1.25 if sides == 4 else 1), z) for z, r in self.profile] + [(0, rise)]
        self.torso = lathe(paint(coat), points, parent=self.body, sides=sides)
        fuzz(self.torso, .016 * k, 7000, .0026)
        if kind == 'coat' and STYLE.name != 'paper':
            fuzz(ring(paint(trim), (0, 0, hem + .012 * k), self.girth, .021 * k, self.body), .012 * k, 2500, .0026)
        self.shoulder_z = hem + (rise - hem) * .84
        self.shoulder_y = self.wide(self.shoulder_z) * .92 + .008 * k

    def wide(self, z):
        """The body's radius at a height above the hips."""
        for (z0, r0), (z1, r1) in zip(self.profile, self.profile[1:]):
            if z <= z1:
                return r0 + (r1 - r0) * clamp01((z - z0) / max(1e-6, z1 - z0))
        return self.profile[-1][1]

    def on_body(self, az, z, off=0.0):
        """A point on the front of the body: az around it, z above the hips."""
        r = self.wide(z) + off
        return Vector((r * math.cos(az), r * math.sin(az), z))

    def _head(self, shape, kind, skin, fur, muzzle, muzzle_color, face, hair_color):
        R, k = self.R, self.k
        self.head = empty((0, 0, 0), self.neck)
        radii = tuple(v * R for v in shape)
        self.skull = Skull((0, 0, .90 * radii[2]), radii, 'block' if kind == 'block' else 'ball')
        m = paint(skin, 'hair' if fur else SKIN)
        if kind == 'block':
            box(m, self.skull.c, [2 * r for r in radii], self.head, .22 * R)
        else:
            o = ball(m, self.skull.c, radii, self.head, detail=48, lump=.2)
            if fur:
                fuzz(o, .012 * k, 6000, .0024)
        snout = None
        if muzzle:
            r = (.34 + .42 * muzzle) * R, .46 * R, .34 * R
            snout = Skull(self.skull.c + Vector((.60 * R, 0, -.26 * R)), r)
            o = ball(paint(muzzle_color or skin, 'hair' if fur else SKIN), snout.c, r, self.head, detail=32, lump=.15)
            fuzz(o, .007 * k, 1500, .0024)
        elif not fur and not STYLE.facets and kind != 'block':
            for side in (-1, 1):   # plain ears for people
                ball(m, self.skull.c + Vector((-.05 * R, side * .985 * radii[1], -.06 * R)), (.10 * R, .07 * R, .16 * R), self.head, detail=16)
        self.face = Face(self.head, self.skull, snout, **{'hair': hair_color, 'skin': skin,
                         **({'nose': '#2a1c1a', 'blush': None} if muzzle else {}), **face})

    def _limbs(self, coat, trim, trousers, shoes, hand, arms):
        k, w = self.k, self.limb
        leg, sleeve, m_hand = paint(trousers), paint(coat), paint(hand, SKIN)
        self.arm = (.172 * k * arms, .168 * k * arms)
        self.legs, self.arms, self.sunk = [], [], [0, 0]
        for _ in (0, 1):
            upper, lower = capsule(leg, .046 * k * w, .042 * k * w, self.leg, self.root), capsule(leg, .042 * k * w, .038 * k * w, self.leg, self.root)
            knee = ball(paint(trim), (0, 0, 0), .048 * k * w, self.root, detail=16) if STYLE.joints else None
            shoe = empty((0, 0, 0), self.root)
            m = paint(shoes, HARD if STYLE.name == 'wood' else CLOTH, sheen=0)
            ball(m, (.028 * k, 0, -.032 * k), (.082 * k, .046 * k, .040 * k), shoe, detail=22)
            ball(m, (-.002 * k, 0, -.005 * k), (.048 * k, .044 * k, .052 * k), shoe, detail=18)
            self.legs.append((upper, lower, knee, shoe))
        for _ in (0, 1):
            upper, lower = capsule(sleeve, .043 * k * w, .039 * k * w, self.arm[0], self.body), capsule(sleeve, .039 * k * w, .036 * k * w, self.arm[1], self.body)
            for o in (upper, lower):
                fuzz(o, .009 * k, 1300, .0026)
            ring(paint(trim), (0, 0, self.arm[1] - .028 * k), .036 * k * w, .013 * k, lower)
            elbow = ball(paint(trim), (0, 0, 0), .045 * k * w, self.body, detail=16) if STYLE.joints else None
            palm = empty((0, 0, 0), self.body)
            ball(m_hand, (.012 * k, 0, 0), (.050 * k, .036 * k, .040 * k), palm, detail=20)
            ball(m_hand, (.010 * k, 0, .036 * k), (.026 * k, .017 * k, .020 * k), palm, detail=14, turn=(0, -.7, 0))
            self.arms.append((upper, lower, elbow, palm))

    def _extras(self, extras, coat, trim):
        k, up = self.k, lambda q: self.hem + (self.rise - self.hem) * q
        self.scarf = None
        for name in extras:
            if name == 'buttons':
                for q in (.28, .46, .64):
                    ball(paint(trim, GLOSS), self.on_body(0, up(q), .003 * k), (.008 * k, .015 * k, .015 * k), self.body, detail=14)
            elif name == 'pockets':
                for side in (-1, 1):
                    box(paint(trim), self.on_body(side * .7, up(.30), .002 * k), (.02 * k, .07 * k, .014 * k), self.body, .004 * k, (0, 0, side * .7))
            elif name == 'apron':
                def sheet(a, z0, z1):
                    return surface(paint(trim), lambda u, v: self.on_body((u * 2 - 1) * a, z0 + (z1 - z0) * v, .013 * k), 24, 16, parent=self.body)
                sheet(.95, up(.05), up(.52)), sheet(.60, up(.50), up(.84))
                ring(paint(trim), (0, 0, up(.51)), self.wide(up(.51)) + .008 * k, .011 * k, self.body)
            elif name == 'belt':
                ring(paint('#3b2418', HARD), (0, 0, up(.36)), self.wide(up(.36)) + .002 * k, .014 * k, self.body)
                box(paint('#d8b04a', 'metal'), self.on_body(0, up(.36), .014 * k), (.012 * k, .05 * k, .04 * k), self.body, .004 * k)
            elif name == 'scarf':
                z = self.rise - .012 * k
                fuzz(ring(paint(trim), (0, 0, z), self.wide(z) + .040 * k, .034 * k, self.body), .012 * k, 3000, .0026)
                self.scarf = empty((-.075 * k, -.075 * k, z), self.body)
                fuzz(box(paint(trim), (0, 0, -.10 * k), (.028 * k, .068 * k, .21 * k), self.scarf, .012 * k), .012 * k, 900, .0026)
                fuzz(box(paint(trim), (.012 * k, .02 * k, -.085 * k), (.026 * k, .06 * k, .17 * k), self.scarf, .012 * k, (.25, 0, 0)), .012 * k, 800, .0026)
            elif name == 'bow':
                at = self.on_body(0, up(.93), .02 * k)
                for side in (-1, 1):
                    cone_ = lathe(paint(trim), [(0, 0), (.012 * k, 0), (.036 * k, .058 * k), (0, .062 * k)], at, self.body, (-side * PI / 2, 0, 0), 16)
                    cone_.scale = (.6, 1, 1)
                ball(paint(trim), at, .017 * k, self.body, detail=14)
            elif name == 'backpack':
                back = self.wide(up(.62))
                box(paint(trim), (-back - .055 * k, 0, up(.62)), (.12 * k, .22 * k, .27 * k), self.body, .03 * k)
                box(paint(trim), (-back - .125 * k, 0, up(.52)), (.04 * k, .15 * k, .11 * k), self.body, .015 * k)
                for side in (-1, 1):
                    tube(paint(trim), [self.on_body(side * a, up(q), .008 * k) for a, q in ((2.3, .40), (1.5, .42), (.8, .55), (.62, .72), (.9, .86), (1.8, .90))], .012 * k, self.body)
            elif name == 'cape':
                self.cape = surface(paint(trim), lambda u, v: Vector((-1, 0, 0)) * (self.wide(self.rise - .05 * k) * .9 + .16 * k * v ** 1.3)
                                    + Vector((.05 * k * abs(2 * u - 1), (u * 2 - 1) * (.10 + .10 * v) * k, self.rise - .04 * k - v * (self.rise - self.hem) * .95)), 16, 14, parent=self.body)
            elif name == 'heart':
                plate(paint(trim), heart(.045 * k), .012 * k, self.on_body(-.5, up(.70), .008 * k), self.body, (0, 0, PI / 2 - .5), .003)
            else:
                raise ValueError(f'unknown extra {name!r}')

    # ----- acting
    def gait(self, distance, stride=None, lift=.085, duty=.6):
        """Feet for a walk after `distance` metres. A planted foot moves back exactly as fast as the body
        moves on, so it never slides. stride: metres for two steps, about 1.4 x leg length each way."""
        stride = stride or self.hip_z * 1.45
        feet = []
        for i in (0, 1):
            u, a = (distance / stride + .5 * i) % 1, duty * stride / 2
            if u < duty:
                q = u / duty
                feet.append((a - 2 * a * q, 0, -.30 * max(0, 1 - q * 6) + .55 * max(0, (q - .78) / .22)))
            else:
                q = (u - duty) / (1 - duty)
                feet.append((-a + 2 * a * q * q * (3 - 2 * q), lift * self.k * math.sin(PI * q), .55 * (1 - q) ** 1.3 - .30 * q * q))
        return feet

    def pose(self, at=(0, 0, 0), yaw=0.0, lean=(0, 0, 0), shift=(0, 0, 0), head=(0, 0, 0), feet=None, hands=(None, None),
             elbows=(None, None), swing=(0, 0), squash=0.0, tail=0.0, ears=(0, 0), flow=0.0):
        """at: the point on the ground between the feet. yaw: 0 looks along +x, -pi/2 looks at the usual camera.
        lean=(to its right, forward, twist) about the hips. shift: the hips off centre. head=(turn left, nod
        down, tilt). hands: (right, left) points in the world, or None to hang and swing. elbows: directions
        the elbows point. feet: [(forward, up, toe pitch[, sideways]), ...] or gait(). squash: .1 lands, -.1 stretches."""
        k = self.k
        self.root.location, self.root.rotation_euler = at, (0, 0, yaw)
        self.feet = [(tuple(feet[i]) if feet else (0, 0, 0)) for i in (0, 1)]
        side = lambda f: f[3] if len(f) > 3 else 0.0
        limit = min(math.sqrt(max(.0001, (2 * self.leg * .995) ** 2 - (f[0] - shift[0]) ** 2 - (side(f) - shift[1]) ** 2))
                    + .075 * k + f[1] for f in self.feet) - self.hip_z
        dx, dy, dz = shift[0], shift[1], min(shift[2], limit)   # knees never over-stretch, planted feet stay put
        self.body.location = (dx, dy, self.hip_z + dz)
        self.body.rotation_euler = (lean[0], lean[1] + self.stoop, lean[2])
        self.body.scale = (1 + squash * .5, 1 + squash * .5, 1 - squash)
        self.head.rotation_euler = (head[2], head[1] - self.stoop * .8, head[0])
        if self.scarf:
            self.scarf.rotation_euler = (0, .30 + flow, 0)
        if self.tail:
            self.tail(tail)
        for i, e in enumerate(self.ears):
            e.rotation_euler = ((1 if i else -1) * ears[i] * .9, -.35 * abs(ears[i]), 0)
        self._legs(dx, dy, dz, side)
        self._arms(hands, elbows, swing)

    def _legs(self, dx, dy, dz, side):
        k = self.k
        apart = min(.085 * k, self.girth * .45)
        for i, (upper, lower, knee_ball, shoe) in enumerate(self.legs):
            s, f = 1 if i else -1, self.feet[i]
            ankle = Vector((f[0], s * apart + side(f), .075 * k + f[1]))
            hip = Vector((dx, dy + s * apart * .75, self.hip_z + dz))
            knee, ankle, _ = reach(hip, ankle, self.leg, self.leg, (1, .12 * s, 0))
            aim(upper, hip, knee), aim(lower, knee, ankle)
            if knee_ball:
                knee_ball.location = knee
            shoe.location, shoe.rotation_euler = ankle, (0, f[2], 0)

    def _arms(self, hands, elbows, swing):
        k, to_body, self.sunk = self.k, world(self.body).inverted(), []
        for i, (upper, lower, elbow_ball, palm) in enumerate(self.arms):
            s = 1 if i else -1
            shoulder = Vector((0, s * self.shoulder_y, self.shoulder_z))
            if hands[i] is None:
                reach_ = sum(self.arm) * .90
                target = shoulder + Vector((math.sin(swing[i]) * reach_ + .03 * k, s * (.05 * k + .4 * max(0, self.girth - self.shoulder_y)), -math.cos(swing[i]) * reach_))
                pole = (-1, s * .3, 0)
            else:
                target, pole = to_body @ Vector(hands[i]), elbows[i] or (-.35, s * .8, -.6)
            elbow, end, short = reach(shoulder, target, *self.arm, pole)
            inside = self._inside(shoulder, elbow, end)
            if inside and not elbows[i]:        # swing the elbow out of the body, as far as it needs
                out = clamp01(inside / (.05 * k))
                elbow, end, short = reach(shoulder, target, *self.arm, Vector(pole).lerp(Vector((.30, s * 1.1, .15)), out))
            self.sunk.append(self._inside(shoulder, elbow, end) / k)
            if hands[i] is not None and short > .012 * k:
                MISSES.append((self, i, short, Vector(hands[i])))
            aim(upper, shoulder, elbow), aim(lower, elbow, end)
            if elbow_ball:
                elbow_ball.location = elbow
            palm.location, palm.rotation_euler = end, (end - elbow).to_track_quat('X', 'Z').to_euler()

    def _inside(self, shoulder, elbow, end):
        """How deep the outside of an arm bent like this runs through the torso."""
        deep = 0.0
        for a, b, qs in ((shoulder, elbow, (.5, .75, 1)), (elbow, end, (.25, .5, .75))):
            for q in qs:
                p = a.lerp(b, q)
                if self.hem < p.z < self.rise:
                    deep = max(deep, self.wide(p.z) + .030 * self.k - math.hypot(p.x, p.y))
        return deep

    # ----- where things are, for props and for the checks
    def hand(self, i):
        """Where hand i (0 right, 1 left) really is in the world after pose()."""
        return world(self.arms[i][3]).translation

    def eyeline(self):
        return world(self.head) @ self.skull.c

    def outline(self):
        """Points that must be seen: the head's six sides, chest, hips."""
        m, s = world(self.head), self.skull
        around = [s.c + Vector(d) * r for d, r in (((1, 0, 0), s.r.x), ((0, 1, 0), s.r.y), ((0, -1, 0), s.r.y), ((0, 0, 1), s.r.z), ((0, 0, -1), s.r.z))]
        return [m @ p for p in around], [world(self.body) @ Vector((0, 0, self.shoulder_z)), world(self.body) @ Vector((0, 0, 0))]


def clamp01(q):
    return max(0.0, min(1.0, q))


class Trail:
    """Footprints that appear as each foot lifts. The walker goes straight from start along yaw."""

    def __init__(self, figure, start, yaw, stride, color, height=lambda x, y: 0, before=10, after=8, duty=.6):
        k, c, s = figure.k, math.cos(yaw), math.sin(yaw)
        a, self.prints = duty * stride / 2, []
        m = paint(color, 'ground')
        for j in range(-before * 2, after * 2):
            land = j / 2 * stride
            d, side = land + a + .02 * k, (.085 if j % 2 else -.085) * k
            x, y = start[0] + c * d - s * side, start[1] + s * d + c * side
            o = ball(m, (x, y, height(x, y) + .001), (.088 * k, .05 * k, .007), None, (0, 0, yaw), detail=14)
            self.prints.append((o, land + duty * stride))

    def at(self, distance):
        for o, gone in self.prints:
            hide(o, distance < gone)
