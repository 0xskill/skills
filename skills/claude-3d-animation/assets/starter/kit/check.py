"""Looks through the camera at every pose without rendering anything: is the star in the picture, is
something in front of it, does anything happen, do hands reach, do feet slide or hover, do arms go through things."""
import math

from bpy_extras.object_utils import world_to_camera_view
import bpy
from mathutils import Vector

from .figure import CAST, MISSES
from .shapes import family, world

TINY = .07      # metres: snowflakes, crumbs and bulbs do not hide anyone
STILL = .004    # of the picture's height between two poses: breathing, no more
LONG = 1.0       # seconds
HOVER = .04, .7 # of a figure's height, seconds: a hop is over sooner, whoever stays up longer stands on nothing
SUNK = .06      # of a figure's height: the whole sleeve is under the coat and comes out somewhere else


def _clear(o):
    return max(o.dimensions) < TINY or any(s.material and s.material.get('clear') for s in o.material_slots)


def _name(o, owners):
    while o:
        if o.name in owners or o.get('called'):
            return owners.get(o.name) or o['called']
        if o.parent is None:
            break
        o = o.parent
    kinds = {x.data.name.split('.')[0] for x in family(o) if x.data}
    return f'{"/".join(sorted(kinds)[:3])} at ({o.location.x:.1f}, {o.location.y:.1f}, {o.location.z:.1f})'


class _Sight:
    def __init__(self, scene, owners):
        self.scene, self.owners = scene, owners

    def fresh(self):
        for o in self.scene.objects:
            if o.hide_viewport != o.hide_render:
                o.hide_viewport = o.hide_render
        bpy.context.view_layer.update()
        self.graph = bpy.context.evaluated_depsgraph_get()

    def hit(self, a, b, own, stop=0.0):
        """The first solid thing between two points that is not in `own`, and where."""
        a, b = Vector(a), Vector(b)
        way, start = (b - a).normalized(), a
        for _ in range(24):
            left = (b - start).length - stop
            if left <= 0:
                return None, None
            hit, at, _, _, o, _ = self.scene.ray_cast(self.graph, start, way, distance=left)
            if not hit:
                return None, None
            if o.name not in own and not _clear(o):
                return o, at
            start = at + way * .004
        return None, None

    def between(self, a, b, own, stop=.02):
        return self.hit(a, b, own, stop)[0]


def _stars(shot, sight, owners):
    """STARS in the shot file: figures, objects or (one of them, from, to). All figures if there is none."""
    out = []
    for item in getattr(shot, 'STARS', None) or CAST:
        who, start, end = item if isinstance(item, (tuple, list)) else (item, 0, 1e9)
        root = getattr(who, 'root', who)
        own = {o.name for o in family(root)}
        out.append((_name(root, owners), who, own, start, end))
    return out


def _points(who):
    if hasattr(who, 'outline'):
        return who.outline()
    solid = [o for o in family(who) if o.data and o.type != 'LIGHT']
    if not solid:
        raise ValueError('a STARS object has nothing to see; give the joint that holds the prop')
    corners = [world(o) @ Vector(c) for o in solid if not o.hide_render for c in o.bound_box]    # Blender has no box for what is hidden
    if not corners:
        return [], []
    low, high = [min(c[i] for c in corners) for i in range(3)], [max(c[i] for c in corners) for i in range(3)]
    mid = Vector([(a + b) / 2 for a, b in zip(low, high)])
    return [mid, *[Vector([high[j] if j == i else mid[j] for j in range(3)]) for i in range(3)], *[Vector([low[j] if j == i else mid[j] for j in range(3)]) for i in range(3)]], []


def _feet(who):
    """[(place in the world, on the ground), ...] of a figure or beast."""
    if not hasattr(who, 'feet'):
        return []
    m, apart = world(who.root), min(.085 * who.k, getattr(who, 'girth', 0) * .45)
    if hasattr(who, 'paws'):
        return [(m @ f, down) for f, down in who.feet]
    return [(m @ Vector((f[0], (apart if i else -apart) + (f[3] if len(f) > 3 else 0), f[1])), f[1] < .004) for i, f in enumerate(who.feet)]


def _hovers(who, sight):
    """(gap, thing) when both feet of someone who stands are a little above a thing. Not for who sits or flies."""
    feet, k = _feet(who), getattr(who, 'k', 1)
    if not feet or not all(down for _, down in feet):
        return None
    own, up = {o.name for o in family(who.root)}, Vector((0, 0, 1))
    hips = world(who.body).translation
    if sight.between(hips, hips - up * .15 * k, own, 0):
        return None
    below = [sight.hit(p + up * .08 * k, p - up * .2 * k, own) for p, _ in feet]
    if not all(thing for thing, _ in below):
        return None
    return min(((p.z - at.z, thing) for (p, _), (thing, at) in zip(feet, below)), key=lambda x: x[0])


def _moving(who):
    """The points of a star whose way through the picture counts as movement."""
    head, rest = _points(who)
    return [*head, *rest, *(world(arm[3]).translation.copy() for arm in getattr(who, 'arms', []))]


def _in_head(who, bones):
    """Whether an arm runs inside its owner's skull. A sleeve over a cheek is fine, one that sinks in is not."""
    into, c, r = world(who.head).inverted(), who.skull.c, who.skull.r
    inside = lambda p: sum(((p[i] - c[i]) / r[i]) ** 2 for i in range(3)) < 1
    return any(inside(into @ a.lerp(b, j / 10)) for a, b in bones for j in range(1, 11))


def watch(scene, shot, rate, poses):
    owners = {}
    for who in CAST:
        for o in family(who.root):
            owners[o.name] = who.name
    sight, camera = _Sight(scene, owners), scene.camera
    stars, notes, sizes, before = _stars(shot, sight, owners), [], {}, {}
    note = lambda f, who, what: notes.append((who, what, round(f / rate, 2)))
    last, still, up = {}, [], {}
    for f in poses:
        MISSES.clear()
        shot.pose(f / rate, f)
        sight.fresh()
        t, eye = f / rate, camera.matrix_world.translation
        near = sight.between(eye, eye + camera.matrix_world.to_quaternion() @ Vector((0, 0, -.25)), set(), 0)
        if near:
            note(f, 'camera', f'right behind or inside {_name(near, owners)}')
        step = 0
        for name, who, *_ in [*stars, *((x.name, x) for x in CAST)]:
            now = _moving(who)
            shown = lambda p: world_to_camera_view(scene, camera, p)
            step = max([step, *(math.hypot((a.x - b.x) * scene.render.resolution_x / scene.render.resolution_y, a.y - b.y) for a, b in ((shown(p), shown(q)) for p, q in zip(now, last.get(name, ()))))])
            last[name] = now
        still = [*still, f] if step < STILL else []
        if len(still) >= LONG * rate:
            for g in still if len(still) - 1 < LONG * rate else still[-1:]:
                note(g, 'everybody', 'hardly moves')
        for name, who, own, start, end in stars:
            if not start - 1e-6 <= t <= end + 1e-6:
                continue
            head, rest = _points(who)
            seen = [world_to_camera_view(scene, camera, p) for p in head]
            if all(p.z < 0 or not (0 < p.x < 1 and 0 < p.y < 1) for p in seen):
                note(f, name, 'out of the picture')
                continue
            sizes.setdefault(name, []).append(max(p.y for p in seen) - min(p.y for p in seen))
            for side, cut in (('left', min(p.x for p in seen) < -.005), ('right', max(p.x for p in seen) > 1.005), ('top', max(p.y for p in seen) > 1.005), ('bottom', min(p.y for p in seen) < -.005)):
                if cut:
                    note(f, name, f'{"head " if rest else ""}cut off at the {side}')
            blocks = [x for x in (sight.between(eye, p, own, .05) for p in head) if x]
            if len(blocks) > len(head) * .5:
                note(f, name, f'{"face " if rest else ""}hidden behind {_name(blocks[0], owners)}')
        for who in CAST:
            own = {o.name for o in family(who.root)}
            for i, (upper, lower, _, palm) in enumerate(getattr(who, 'arms', [])):
                a, b, c = (world(o).translation for o in (upper, lower, palm))
                if _in_head(who, [(a, b), (b, b.lerp(c, .8))]):
                    note(f, who.name, f'{"left" if i else "right"} arm goes through its own head')
                if who.sunk[i] > SUNK:
                    note(f, who.name, f'{"left" if i else "right"} arm goes through its own body')
                for p, q in ((a, b), (b, b.lerp(c, .8))):
                    o = sight.between(p, q, own)
                    if o:
                        note(f, who.name, f'{"left" if i else "right"} arm goes through {_name(o, owners)}')
                        break
            gap, thing = _hovers(who, sight) or (0, None)
            up[who.name] = [*up.get(who.name, []), (f, gap, thing)] if gap > HOVER[0] * getattr(who, 'k', 1) else []
            if len(up[who.name]) >= HOVER[1] * rate:
                for g, high, floor in up[who.name] if len(up[who.name]) - 1 < HOVER[1] * rate else up[who.name][-1:]:
                    note(g, who.name, f'feet hover {high * 100:.0f} cm above {_name(floor, owners)}')
            for i, (p, down) in enumerate(_feet(who)):
                was = before.get((who.name, i))
                if was and down and was[1] and was[2] == f - 1 and abs(p.z - was[0].z) < .004 and (p - was[0]).length > .012 * max(.6, who.k):
                    note(f, who.name, f'foot {i} slides {(p - was[0]).length * 100:.0f} cm in one pose')
                before[(who.name, i)] = (p.copy(), down, f)
        for who, i, short, target in MISSES:     # a hand waved in the air may stay short; one that wants a thing may not
            palm = world(who.arms[i][3]).translation
            thing = sight.between(palm, target + (target - palm).normalized() * .05, {o.name for o in family(who.root)}, 0)
            if thing:
                note(f, who.name, f'{"left" if i else "right"} hand falls {short * 100:.0f} cm short of {_name(thing, owners)}')
    return dict(problems=_spans(notes, 1 / rate), heads={k: [round(min(v), 3), round(max(v), 3)] for k, v in sizes.items()})


def _spans(notes, step):
    """'hidden' at 1.0, 1.1, 1.2 becomes one line 1.0-1.2. Slides and gaps keep their largest number."""
    lines = {}
    for who, what, t in notes:
        key = (who, ' '.join('#' if w.isdigit() else w for w in what.split()))
        spans = lines.setdefault(key, [])
        if spans and t - spans[-1][1] < step * 2.5:
            spans[-1][1] = t
            spans[-1][2] = max(spans[-1][2], what, key=lambda s: [int(w) for w in s.split() if w.isdigit()] or [0])
        else:
            spans.append([t, t, what])
    return [dict(who=who, what=what, start=a, end=b) for (who, _), spans in lines.items() for a, b, what in spans]
