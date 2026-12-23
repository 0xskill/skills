"""Shapes. Everything on the set is built from these. Sizes are metres, angles radians, z is up.
They follow the style: paper gets few flat faces, clay gets hand-made unevenness."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

from .clock import TAU
from .style import GLOSS, STYLE, lamp, paint

PI = math.pi
scene = bpy.context.scene
_meshes = {}


# ---------- objects ----------
def put(mesh, at=(0, 0, 0), parent=None, turn=(0, 0, 0), scale=(1, 1, 1)):
    o = bpy.data.objects.new(mesh.name if mesh else 'point', mesh)
    scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale, o.parent = at, turn, scale, parent
    return o


def empty(at=(0, 0, 0), parent=None, turn=(0, 0, 0)):
    """An invisible joint. Parent things to it, then move or turn the joint."""
    return put(None, at, parent, turn)


def call(o, name):
    """Give a prop a name, so the checks can talk about it: call(lantern, 'lantern')."""
    o['called'] = name
    return o


def world(o):
    """Where an object really is, worked out from the values set so far (no waiting for Blender)."""
    m = Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return world(o.parent) @ m if o.parent else m


def hide(objects, flag=True):
    for o in objects if isinstance(objects, (list, tuple)) else [objects]:
        o.hide_render = flag


def aim(o, a, b):
    """Lay an object that points along +z (a capsule, a cone) from a to b."""
    o.location = a
    o.rotation_euler = (Vector(b) - Vector(a)).to_track_quat('Z', 'Y').to_euler()


def _lumpy(bm, size, lump):
    amount = STYLE.lump * size * lump
    if not amount:
        return
    seed = random.random() * 50
    for v in bm.verts:
        n = noise.noise_vector(v.co * (1.9 / size) + Vector((seed, 0, 0)))
        v.co += n * amount


def _mesh(key, material, make, smooth=True, size=0, lump=1.0):
    """Build once and share, except in clay, where no two pieces are the same."""
    key = (key, material.name if material else None, STYLE.name)
    if key in _meshes and not (size and STYLE.lump):
        return _meshes[key]
    bm = bmesh.new()
    make(bm)
    if size:
        _lumpy(bm, size, lump)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(str(key[0][0]))
    bm.to_mesh(me)
    bm.free()
    if material:
        me.materials.append(material)
    if smooth is not None:
        me.polygons.foreach_set('use_smooth', [smooth and not STYLE.facets] * len(me.polygons))
    _meshes[key] = me
    return me


def _three(r):
    return tuple(round(v, 5) for v in ((r, r, r) if isinstance(r, (int, float)) else r))


def _bevel(bm, width, segments=3):
    for f in bm.faces:
        f.smooth = False
    edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .6]
    if not (width and edges):
        return
    made = bmesh.ops.bevel(bm, geom=edges, offset=width, segments=segments, profile=.5,
                           affect='EDGES', clamp_overlap=True)
    for f in made['faces']:
        f.smooth = True


# ---------- solids ----------
def ball(m, at, r, parent=None, turn=(0, 0, 0), detail=28, lump=1.0):
    """r is one radius or (x, y, z). In paper style it is folded card, not a sphere. lump: how uneven in
    clay; keep it low (.2) where something is stuck onto the surface."""
    r = _three(r)
    round_ = m.get('finish') != GLOSS and STYLE.facets

    def make(bm):
        if round_:
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
        else:
            bmesh.ops.create_uvsphere(bm, u_segments=detail, v_segments=detail // 2, radius=1)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*r, 1)), verts=bm.verts)
    size = 0 if m.get('finish') == GLOSS else max(r)
    return put(_mesh(('ball', r, detail), m, make, True, size, lump), at, parent, turn)


def box(m, at, size, parent=None, bevel=.03, turn=(0, 0, 0)):
    size = _three(size)
    if STYLE.facets:
        bevel = min(bevel, .003)

    def make(bm):
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*size, 1)), verts=bm.verts)
        if STYLE.lump:
            bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
        _bevel(bm, min(bevel, min(size) * .45))
    return put(_mesh(('box', size, bevel), m, make, None, min(size) * .8), at, parent, turn)


def lathe(m, profile, at=(0, 0, 0), parent=None, turn=(0, 0, 0), sides=40):
    """A turned shape from (radius, height) pairs, bottom to top: cups, bells, bodies, wheels.
    sides=4 makes it square, 6 a nut."""
    profile = tuple((round(r, 5), round(z, 5)) for r, z in profile)
    if STYLE.facets and sides > STYLE.facets:
        sides = STYLE.facets

    def make(bm):
        rings = []
        for r, z in profile:
            if r > 1e-4:
                spin = PI / 4 if sides == 4 else 0
                rings.append([bm.verts.new((r * math.cos(i * TAU / sides + spin),
                                            r * math.sin(i * TAU / sides + spin), z)) for i in range(sides)])
            else:
                rings.append([bm.verts.new((0, 0, z))] * sides)
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                corners = list(dict.fromkeys((a[i], a[j], b[j], b[i])))
                if len(corners) > 2:
                    bm.faces.new(corners)
    wide = max(r for r, _ in profile)
    return put(_mesh(('lathe', profile, sides), m, make, sides > 8, wide), at, parent, turn)


def cylinder(m, at, r, height, parent=None, turn=(0, 0, 0), bevel=.01, sides=40):
    """Stands on `at` and rises along +z."""
    b = min(bevel, r * .4, height * .4)
    return lathe(m, [(0, 0), (r - b, 0), (r - b * .3, b * .3), (r, b), (r, height - b),
                     (r - b * .3, height - b * .3), (r - b, height), (0, height)], at, parent, turn, sides)


def cone(m, at, r1, r2, height, parent=None, turn=(0, 0, 0), sides=40):
    top = [(r2, height), (0, height)] if r2 > 1e-4 else [(0, height)]
    return lathe(m, [(0, 0), (r1 * .97, 0), (r1, height * .02)] + top, at, parent, turn, sides)


def ring(m, at, big, small, parent=None, turn=(0, 0, 0)):
    """A torus lying flat: rims, collars, tyres."""
    n = 6 if STYLE.facets else 14
    circle = [(big + small * math.cos(i * TAU / n), small * math.sin(i * TAU / n)) for i in range(n + 1)]
    return lathe(m, circle, at, parent, turn, 44)


def capsule(m, r1, r2, length, parent=None):
    """A limb from its own origin along +z, round at both ends. Place it with aim()."""
    n = 2 if STYLE.facets else 6
    low = [(r1 * math.sin(i * PI / 2 / n), -r1 * math.cos(i * PI / 2 / n)) for i in range(n + 1)]
    high = [(r2 * math.cos(i * PI / 2 / n), length + r2 * math.sin(i * PI / 2 / n)) for i in range(n + 1)]
    return lathe(m, low + high, (0, 0, 0), parent, sides=20)


def plate(m, outline, depth, at=(0, 0, 0), parent=None, turn=(0, 0, 0), bevel=.008):
    """A flat outline in the x-z plane with a thickness along y: stars, gears, signs, cut card."""
    outline = tuple((round(x, 5), round(z, 5)) for x, z in outline)
    if STYLE.facets:
        bevel = min(bevel, .001)

    def make(bm):
        face = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in outline])
        out = bmesh.ops.extrude_face_region(bm, geom=[face])['geom']
        bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in out if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        _bevel(bm, bevel, 2)
    return put(_mesh(('plate', outline, depth, bevel), m, make, None), at, parent, turn)


def star(r, inner=None, points=5):
    inner = inner or r * .52
    return [((inner if i % 2 else r) * math.sin(i * PI / points),
             (inner if i % 2 else r) * math.cos(i * PI / points)) for i in range(2 * points)]


def heart(s):
    return [(s * math.sin(a) ** 3, s * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a)
             - math.cos(4 * a)) / 16) for a in [i * TAU / 36 for i in range(36)]]


def gear(teeth=12, size=.03, width=.5):
    """Outline of a cog. Cogs of one `size` fit each other when their middles are size * (teeth1 + teeth2) apart;
    `meshed` gives the turn that puts the teeth of one between the teeth of the other."""
    out, low, high = [], size * (teeth - 1.25), size * (teeth + 1)
    for i in range(teeth):
        a, step = i * TAU / teeth, TAU / teeth
        for part, r in ((0, low), (.5 - width / 2, low), (.5 - width * .32, high), (.5 + width * .32, high), (.5 + width / 2, low)):
            out.append((r * math.sin(a + part * step), r * math.cos(a + part * step)))
    return out


def meshed(turn, teeth, other, toward):
    """The turn of the cog with `other` teeth that is driven by one at `turn`. toward: the way from the first middle
    to the second, as an angle from straight up, clockwise as we look at the faces."""
    step = TAU / other
    return toward + PI - step * (.5 - (toward - turn) * teeth / TAU)


def letters(m, text, size, at=(0, 0, 0), parent=None, turn=(PI / 2, 0, 0), depth=.01):
    """Solid letters or numbers in Blender's own font, facing -y: clock faces, shop signs."""
    c = bpy.data.curves.new('letters', 'FONT')
    c.body, c.size, c.extrude, c.bevel_depth = text, size, depth, 0 if STYLE.facets else size * .02
    c.align_x, c.align_y = 'CENTER', 'CENTER'
    c.materials.append(m)
    return put(c, at, parent, turn)


# ---------- things that bend ----------
def smooth_line(points, n=6):
    """A curve through all the points."""
    p = [Vector(q) for q in points]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for j in range(n):
            q = j / n
            out.append(.5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q
                             + (3 * b - a - 3 * c + d) * q ** 3))
    return out + [p[-2]]


def tube(m, points, r, parent=None, closed=False, at=(0, 0, 0), turn=(0, 0, 0), taper=None):
    """A rope, wire, tail, smile. taper: thickness from start to end, e.g. (1, .2)."""
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', r, 1 if STYLE.facets else 4, True
    s = c.splines.new('POLY')
    s.points.add(len(points) - 1)
    s.use_cyclic_u, s.use_smooth = closed, not STYLE.facets
    if taper:
        for i, p in enumerate(s.points):
            p.radius = taper[0] + (taper[1] - taper[0]) * i / max(1, len(points) - 1)
    c.materials.append(m)
    o = put(c, at, parent, turn)
    bend(o, points)
    return o


def bend(o, points):
    """New points for a tube (the same number as before): ropes that swing, tails that wag."""
    for p, q in zip(o.data.splines[0].points, points):
        p.co = (*q, 1)
    o.data.update_tag()


def surface(m, f, nu, nv, at=(0, 0, 0), parent=None, turn=(0, 0, 0)):
    """A sheet from f(u, v) -> (x, y, z), u and v from 0 to 1: cloth, land, curtains, petals."""
    points = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i)
             for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new('surface')
    me.from_pydata(points, [], faces)
    me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [not STYLE.facets] * len(me.polygons))
    me.update()
    return put(me, at, parent, turn)


def fuzz(o, length, count, thick=.0028, curl=.35, bare=None, seed=0):
    """Felt fibres or fur. Does nothing in the other styles. bare=(centre, radius) keeps a face clear."""
    if not STYLE.hairs or not o.data.polygons:
        return o
    if o.data.users > 1:
        o.data = o.data.copy()
    system = o.modifiers.new('fuzz', 'PARTICLE_SYSTEM').particle_system
    system.seed = seed
    s = system.settings
    s.type, s.count, s.hair_length = 'HAIR', max(10, int(count * STYLE.hairs)), length
    s.brownian_factor, s.root_radius, s.tip_radius, s.radius_scale = length * curl, 1, .3, thick
    s.hair_step = s.display_step = s.render_step = 3
    if bare:
        group = o.vertex_groups.new(name='hair')
        m = Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
        group.add([v.index for v in o.data.vertices
                   if ((m @ v.co) - Vector(bare[0])).length > bare[1]], 1, 'REPLACE')
        system.vertex_group_density = 'hair'
    return o


# ---------- light in things, many of one thing ----------
def glow(at, r, color, power, parent=None, detail=20):
    """A bulb. color is linear (1, .5, .1); change its brightness with dim()."""
    o = ball(lamp(), at, r, parent, detail=detail)
    o.color = (*color, power / 10)
    return o


def dim(o, power):
    o.color = (*o.color[:3], power / 10)


def group(objects, name='group'):
    """Turn a built thing (with its fuzz) into a stamp that copies() repeats at almost no cost."""
    c = bpy.data.collections.new(name)
    for o in objects:
        for old in list(o.users_collection):
            old.objects.unlink(o)
        c.objects.link(o)
    return c


def copies(stamp, at, size=1.0, turn=0.0, parent=None):
    o = empty(at, parent, (0, 0, turn))
    o.instance_type, o.instance_collection = 'COLLECTION', stamp
    o.scale = (size,) * 3 if isinstance(size, (int, float)) else size
    return o


def family(o):
    """An object and everything parented to it."""
    return [o] + [x for child in o.children for x in family(child)]


# ---------- ground ----------
def rolling(x, y, height=.28, size=1.0):
    """Gentle, uneven ground."""
    x, y = x / size, y / size
    return height * noise.noise((x * .35, y * .35, 0)) + height * .3 * noise.noise((x * 1.3, y * 1.3, 3))


def ground(m, height, x=(-8, 8), y=(-6, 14), step=.2):
    """Land from height(x, y). Keep the function: feet, props and footprints need it too."""
    nx, ny = int((x[1] - x[0]) / step), int((y[1] - y[0]) / step)
    at = lambda u, v: (x[0] + (x[1] - x[0]) * u, y[0] + (y[1] - y[0]) * v)
    return surface(m, lambda u, v: (*at(u, v), height(*at(u, v))), nx, ny)
