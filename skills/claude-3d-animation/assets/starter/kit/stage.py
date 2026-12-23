"""Light, sky, camera, weather and smoke. Light colours are linear (r, g, b)."""
import math
import random

import bpy
from mathutils import Matrix, Vector, noise

from .clock import TAU, wobble
from .shapes import PI, ball, empty, glow, lathe, plate, put, scene
from .style import STYLE, paint, rgb

WARM, COOL, CANDLE, MOON, SUNSET = (1, .66, .38), (.52, .66, 1), (1, .50, .18), (.46, .60, 1), (1, .46, .26)


# ---------- light ----------
def light(kind, at, power, color=(1, 1, 1), size=1.0, to=None, parent=None):
    """kind AREA (a soft box, watts), SPOT, POINT (a bulb, watts) or SUN (power 1-5, size = softness)."""
    d = bpy.data.lights.new('light', kind)
    d.energy, d.color = power, color
    if kind == 'AREA':
        d.size = size
    elif kind == 'SUN':
        d.angle = size
    else:
        d.shadow_soft_size = size
        if kind == 'SPOT':
            d.spot_size, d.spot_blend = 1.0, .6
    o = put(d, at, parent)
    if to is not None:
        point(o, to)
    return o


def point(o, to):
    o.rotation_euler = (Vector(to) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()


def three_lights(on, facing=-PI / 2, size=1.0, key=WARM, fill=COOL, rim=(1, .9, .8), power=1.0):
    """Key, fill and a rim that cuts the figure out of the background. `on`: the point to light (a chest),
    facing: where the camera stands. Returns the three, so pose() can change them."""
    on = Vector(on)
    place = lambda turn, far, up: on + Vector((math.cos(facing + turn), math.sin(facing + turn), 0)) * far * size + Vector((0, 0, up * size))
    return (light('AREA', place(-.85, 3.2, 2.2), 190 * power * size ** 2, key, 1.6 * size, on),
            light('AREA', place(1.0, 3.6, 1.2), 60 * power * size ** 2, fill, 3.0 * size, on),
            light('AREA', place(2.5, 3.0, 2.6), 170 * power * size ** 2, rim, 1.0 * size, on))


def sky(stops, strength=.7):
    """stops: [(height 0..1, colour as '#rrggbb'), ...] from the horizon up. Returns the strength socket."""
    w = bpy.data.worlds.new('sky')
    scene.world, w.use_nodes = w, True
    nt = w.node_tree
    out = nt.nodes['Background']
    out.inputs[1].default_value = strength
    split, ramp = nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Generated'], split.inputs[0])
    nt.links.new(split.outputs['Z'], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], out.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = stops[0][0], (*rgb(stops[0][1]), 1)
    e[1].position, e[1].color = stops[-1][0], (*rgb(stops[-1][1]), 1)
    for at, color in stops[1:-1]:
        e.new(at).color = (*rgb(color), 1)
    return out.inputs[1]


# ---------- camera ----------
class Camera:
    """lens: 24-35 wide places, 40-55 people, 70-100 faces and hands. fstop .2-.6 gives the soft
    background of a small set; raise it for wide shots."""

    def __init__(self, lens=50, fstop=.35):
        self.data = bpy.data.cameras.new('camera')
        self.o = put(self.data)
        scene.camera = self.o
        self.data.lens, self.data.dof.use_dof = lens, True
        self.data.dof.aperture_fstop, self.data.dof.aperture_blades = fstop, 7

    def look(self, at, to, focus=None, roll=0.0, lens=None, shake=0.0, t=0.0):
        """Stand at `at`, look at `to`, keep `focus` sharp (a face). shake: metres of hand-held drift."""
        at, to = Vector(at), Vector(to)
        if shake:
            at = at + Vector((wobble(t, 1.1, 1), wobble(t, 1.3, 5), wobble(t, .9, 9))) * shake
        turn = (to - at).to_track_quat('-Z', 'Y') @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()
        self.o.location, self.o.rotation_euler = at, turn.to_euler()
        self.data.dof.focus_distance = (Vector(focus if focus is not None else to) - at).length
        if lens:
            self.data.lens = lens


# ---------- in the air ----------
FALLING = {   # shape, size range, speed range, sideways drift, spin
    'snow': ('ball', (.010, .024), (.5, .9), .22, 0), 'rain': ('drop', (.05, .09), (5, 7), .02, 0),
    'leaves': ('leaf', (.035, .06), (.45, .8), .45, 2.2), 'petals': ('leaf', (.018, .03), (.3, .55), .40, 1.8),
    'confetti': ('chip', (.018, .032), (.5, 1.1), .30, 5.0), 'dust': ('ball', (.003, .006), (-.05, .06), .10, 0)}


def falling(kind, n, x, y, top, colors=('#ffffff',), bottom=0.0, seed=3):
    """Weather inside a box. Returns move(t[, wind]). Keep it off faces: start y behind the actors, and add a
    few large pieces close to the camera in a second call."""
    shape, sizes, speeds, drift, spin = FALLING[kind]
    rnd, height, bits = random.Random(seed), top - bottom, []
    mats = [paint(c, 'soft' if kind in ('snow', 'dust') else 'cloth') for c in colors]
    for i in range(n):
        m, r = mats[i % len(mats)], round(rnd.uniform(*sizes), 3)
        if shape == 'ball':
            o = ball(m, (0, 0, -99), r, detail=8)
        elif shape == 'drop':
            o = ball(m, (0, 0, -99), (.004, .004, r), detail=8)
        elif shape == 'leaf':
            o = plate(m, [(0, -r), (r * .5, -r * .3), (r * .45, r * .3), (0, r), (-r * .45, r * .3), (-r * .5, -r * .3)], .003, (0, 0, -99), bevel=0)
        else:
            o = plate(m, [(-r / 2, -r / 3), (r / 2, -r / 3), (r / 2, r / 3), (-r / 2, r / 3)], .002, (0, 0, -99), bevel=0)
        bits.append((o, rnd.uniform(*x), rnd.uniform(*y), rnd.random() * height, rnd.uniform(*speeds), rnd.random() * TAU))

    def move(t, wind=0.0):
        for o, fx, fy, start, speed, w in bits:
            down = (start + speed * t) % height
            o.location = (fx + drift * math.sin(t * 1.3 + w) + wind * down, fy + drift * .5 * math.sin(t + w * 2), top - down)
            if spin:
                o.rotation_euler = (spin * t + w, w * 2, spin * .7 * t + w * 3)
    return move


def burst(n, color, size=(.01, .03), speed=(.8, 2.2), gravity=3.0, finish='soft', seed=5, up=.6):
    """Snow, sparks, crumbs, paper thrown from a point. Returns throw(seconds since it started, where)."""
    rnd, bits = random.Random(seed), []
    for _ in range(n):
        a, v = rnd.random() * TAU, rnd.uniform(*speed)
        bits.append((ball(paint(color, finish), (0, 0, -99), round(rnd.uniform(*size), 3), detail=10), v * math.cos(a), v * math.sin(a) * .7, v * rnd.uniform(up, up + .8)))

    def throw(age, at, floor=0.0):
        for o, vx, vy, vz in bits:
            z = at[2] + vz * age - gravity * age * age / 2
            stop = max(0.0, age if z > floor else (vz + math.sqrt(max(0, vz * vz + 2 * gravity * max(0, at[2] - floor)))) / gravity)
            o.location = (at[0] + vx * stop, at[1] + vy * stop, max(floor, z)) if age >= 0 else (0, 0, -99)
    return throw


def smoke(at, n=8, rise=2.2, drift=1.0, size=.4, color='#eeeef4', period=4.5, parent=None):
    """Cotton-wool smoke or steam in soft, separate puffs. Returns puff(t[, amount 0..1])."""
    puffs = []
    for i in range(n):
        o = ball(paint(color, 'soft'), (0, 0, -99), 1, parent, detail=44)
        o.data = o.data.copy()
        for v in o.data.vertices:
            v.co *= 1 + .30 * noise.noise(v.co * 2.1 + Vector((i * 7.3, 0, 0)))
        puffs.append(o)

    def puff(t, amount=1.0):
        for i, o in enumerate(puffs):
            q = (t / period + i / n) % 1
            r = (.25 + .75 * q) * size * min(1, q * 9) * (1 - max(0, (q - .72) / .28) ** 2) * amount
            o.location = (at[0] + drift * q * q + .12 * size * math.sin(i * 2 + q * 5), at[1], at[2] + rise * q)
            o.scale, o.rotation_euler = (max(r, 1e-4),) * 3, (q * 2, i, q)
    return puff


# ---------- far away ----------
def stars(n, distance=60, low=.15, seed=5, width=.7):
    """Stars on the sky in the +y direction. In a paper or wood film, cut stars look better: hang plates."""
    r = random.Random(seed)
    return [glow(Vector((r.uniform(-width, width), 1, r.uniform(low, 1.1))).normalized() * distance, r.uniform(.05, .13) * distance / 60,
                 (1, .92, .8), r.uniform(4, 10), detail=8) for _ in range(n)]


def moon(at, r, color=(1, .90, .70), power=.95, halo=2.0):
    """A bright disc with a soft glow, seen from the -y side."""
    o = glow(at, r, color, power, detail=64)
    m = bpy.data.materials.new('halo')
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links
    n.clear()
    far, fade = n.new('ShaderNodeVectorMath'), n.new('ShaderNodeMapRange')
    far.operation, fade.interpolation_type = 'LENGTH', 'SMOOTHERSTEP'
    link.new(n.new('ShaderNodeTexCoord').outputs['Object'], far.inputs[0])
    link.new(far.outputs['Value'], fade.inputs['Value'])
    for key, value in (('From Min', r * .9), ('From Max', r * halo), ('To Min', .62), ('To Max', 0)):
        fade.inputs[key].default_value = value
    shine, mix = n.new('ShaderNodeEmission'), n.new('ShaderNodeMixShader')
    shine.inputs[0].default_value, shine.inputs[1].default_value = (.55, .68, 1, 1), .55
    link.new(fade.outputs[0], mix.inputs[0])
    link.new(n.new('ShaderNodeBsdfTransparent').outputs[0], mix.inputs[1])
    link.new(shine.outputs[0], mix.inputs[2])
    link.new(mix.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0])
    m['clear'] = True
    lathe(m, [(0, 0), (r * halo, 0)], Vector(at) + Vector((0, r * .3, 0)), None, (PI / 2, 0, 0), 64)
    return o
