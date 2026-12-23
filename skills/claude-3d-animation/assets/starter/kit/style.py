"""What everything is made of. Call use_style() once, before anything is built; every material and
every shape then follows it, so one character can be felt, clay, paper or painted wood."""
import bpy

CLOTH, SKIN, HAIR, HARD, GLOSS, METAL, SOFT, GROUND = (
    'cloth', 'skin', 'hair', 'hard', 'gloss', 'metal', 'soft', 'ground')

# rough, bump (how deep), scale (how fine, per metre), sheen, sss, coat, vary (blotches), metal,
# prints (dents and finger prints, 0..1), thumb (how large the hand was that made them)
FINISH = {
    'felt': {
        CLOTH: dict(rough=.95, bump=.8, scale=90, sheen=.6),
        SKIN: dict(rough=.5, bump=.04, scale=30, sss=.12),
        HAIR: dict(rough=.85, bump=.45, scale=60, sheen=.4),
        HARD: dict(rough=.65, bump=.35, scale=16, vary=.28),
        GLOSS: dict(rough=.12, coat=.5),
        METAL: dict(rough=.28, metal=1),
        SOFT: dict(rough=1, bump=1, scale=12, sss=.45),
        GROUND: dict(rough=.9, bump=.5, scale=18, vary=.10, sheen=.3),
    },
    'clay': {
        CLOTH: dict(rough=.50, bump=.25, scale=30, sss=.05, prints=1, vary=.10),
        SKIN: dict(rough=.46, bump=.18, scale=30, sss=.14, prints=.9, vary=.07),
        HAIR: dict(rough=.52, bump=.45, scale=24, prints=1, vary=.12),
        HARD: dict(rough=.56, bump=.35, scale=22, prints=1, thumb=1.7, vary=.14),
        GLOSS: dict(rough=.10, coat=.7),
        METAL: dict(rough=.36, metal=.75, bump=.16, scale=20, prints=.8, thumb=1.3),
        SOFT: dict(rough=.62, bump=.4, scale=14, sss=.3, prints=.8, thumb=2.2),
        GROUND: dict(rough=.62, bump=.5, scale=10, prints=.5, thumb=2, vary=.10),
    },
    'paper': {
        CLOTH: dict(rough=1, bump=.16, scale=170, vary=.035),
        SKIN: dict(rough=1, bump=.12, scale=170, vary=.025),
        HAIR: dict(rough=1, bump=.18, scale=150, vary=.05),
        HARD: dict(rough=1, bump=.22, scale=120, vary=.06),
        GLOSS: dict(rough=.55),
        METAL: dict(rough=.38, metal=.8, bump=.08, scale=120),
        SOFT: dict(rough=1, bump=.12, scale=150, sss=.12),
        GROUND: dict(rough=1, bump=.18, scale=90, vary=.03),
    },
    'wood': {
        CLOTH: dict(rough=.36, bump=.05, scale=30, coat=.30, grain=.05),
        SKIN: dict(rough=.42, bump=.06, scale=30, coat=.20, grain=.16),
        HAIR: dict(rough=.36, bump=.05, scale=30, coat=.30, grain=.06),
        HARD: dict(rough=.50, bump=.10, scale=26, coat=.10, grain=.28),
        GLOSS: dict(rough=.10, coat=.6),
        METAL: dict(rough=.25, metal=1),
        SOFT: dict(rough=.45, bump=.04, scale=30, coat=.15),
        GROUND: dict(rough=.48, bump=.08, scale=20, coat=.10, grain=.10),
    },
}

# hairs: real fibres on cloth; lump: hand-made unevenness; facets: fewer, flat faces like folded card
SHAPE = {
    'felt': dict(hairs=1.0, lump=0.0, facets=0, joints=False),
    'clay': dict(hairs=0.0, lump=.055, facets=0, joints=False),
    'paper': dict(hairs=0.0, lump=0.0, facets=10, joints=False),
    'wood': dict(hairs=0.0, lump=0.0, facets=0, joints=True),
}


class _Style:
    name, hairs, lump, facets, joints = 'felt', 1.0, 0.0, 0, False


STYLE = _Style()
_made, _moving = {}, []


def use_style(name, **changes):
    """use_style('clay') or use_style('felt', hairs=.6). Must run before anything is built."""
    if name not in FINISH:
        raise ValueError(f'unknown style {name!r}: use one of {", ".join(FINISH)}')
    STYLE.name = name
    for key, value in {**SHAPE[name], **changes}.items():
        setattr(STYLE, key, value)


def _ramp(nt, fac, a, b, lo=.3, hi=.7):
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    e[0].position, e[1].position = lo, hi
    e[0].color, e[1].color = (*a, 1), (*b, 1)
    nt.links.new(fac, r.inputs['Fac'])
    return r.outputs['Color']


def _bump(nt, height, strength, distance, before=None):
    k = nt.nodes.new('ShaderNodeBump')
    k.inputs['Strength'].default_value = strength
    k.inputs['Distance'].default_value = distance
    nt.links.new(height, k.inputs['Height'])
    if before:
        nt.links.new(before, k.inputs['Normal'])
    return k.outputs['Normal']


def _noise(nt, where, scale, detail=5):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    nt.links.new(where, n.inputs['Vector'])
    return n.outputs[0]


def _wave(nt, where, kind, scale, distortion):
    w = nt.nodes.new('ShaderNodeTexWave')
    w.wave_type = kind
    w.inputs['Scale'].default_value = scale
    w.inputs['Distortion'].default_value = distortion
    w.inputs['Detail'].default_value = 2
    w.inputs['Detail Scale'].default_value = 1.2
    nt.links.new(where, w.inputs['Vector'])
    return w.outputs['Fac']


def _along(nt, where):
    """Coordinates in which grain runs along the board on its top, front and sides: x + y * (1 - |up|)."""
    split, facing, join = (nt.nodes.new(f'ShaderNode{x}') for x in ('SeparateXYZ', 'SeparateXYZ', 'CombineXYZ'))
    nt.links.new(where, split.inputs[0])
    nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Normal'], facing.inputs[0])

    def calc(kind, *given):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = kind
        for socket, value in zip(n.inputs, given):
            if isinstance(value, (int, float)):
                socket.default_value = value
            else:
                nt.links.new(value, socket)
        return n.outputs[0]
    side = calc('SUBTRACT', 1, calc('ABSOLUTE', facing.outputs[2]))
    nt.links.new(calc('ADD', split.outputs[0], calc('MULTIPLY', split.outputs[1], side)), join.inputs[0])
    nt.links.new(split.outputs[1], join.inputs[1]), nt.links.new(split.outputs[2], join.inputs[2])
    return join.outputs[0]


def _shade(color, k):
    return [min(1, max(0, c * k)) for c in color]


def mat(name, color, rough=.8, bump=0, scale=60, sheen=0, sss=0, coat=0, vary=0, metal=0,
        prints=0, thumb=1, grain=0, glow=0, glass=0, each=0, touched=False):
    """A material from scratch. each: how much every object using it differs in brightness. touched: boil() moves
    its finger prints."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    put = lambda key, value: setattr(b.inputs[key], 'default_value', value)
    put('Base Color', (*color, 1)), put('Roughness', rough), put('Metallic', metal)
    put('Subsurface Weight', sss), put('Subsurface Scale', .3 if sss > .25 else .1)
    put('Subsurface Radius', (.12, .14, .2) if sss > .25 else (.2, .08, .05))
    put('Sheen Weight', sheen), put('Coat Weight', coat), put('Transmission Weight', glass)
    put('Coat Roughness', .25 if rough > .3 else .03)       # varnish spreads a lamp's reflection, an eye does not
    if glow:
        put('Emission Color', (*color, 1)), put('Emission Strength', glow)
    normal = colour = None
    if bump or vary or prints or grain:
        where = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    dents = _noise(nt, where, 4.5 / thumb, 1) if prints else None
    if dents:
        normal = _bump(nt, dents, .5 * prints, .05 * thumb)
    if bump or vary:
        cloud = _noise(nt, where, scale)
        if bump:
            normal = _bump(nt, cloud, bump, .03 if not prints else .012, normal)
        if vary:
            colour = _ramp(nt, dents or cloud, _shade(color, 1 - vary), _shade(color, 1 + vary))
    if prints:   # rings that only show in patches, where a finger has pressed
        finger = nt.nodes.new('ShaderNodeMapping')
        nt.links.new(where, finger.inputs['Vector'])
        if touched:
            _moving.append(finger)
        rings, patch = _wave(nt, finger.outputs[0], 'RINGS', 13 / thumb, 5), _noise(nt, finger.outputs[0], 3 / thumb, 1)
        k = nt.nodes.new('ShaderNodeMath')
        k.operation = 'MULTIPLY'
        nt.links.new(rings, k.inputs[0])
        nt.links.new(_ramp(nt, patch, (0, 0, 0), (1, 1, 1), .50, .60), k.inputs[1])
        normal = _bump(nt, k.outputs[0], .55 * prints, .0045 * thumb, normal)
    if grain:
        lines = _wave(nt, _along(nt, where), 'BANDS', 7, 6)
        colour = _ramp(nt, lines, _shade(color, 1 - grain), _shade(color, 1 + grain * .5), .15, .8)
    if each:
        info, hsv = nt.nodes.new('ShaderNodeObjectInfo'), nt.nodes.new('ShaderNodeHueSaturation')
        span = nt.nodes.new('ShaderNodeMapRange')
        span.inputs['To Min'].default_value, span.inputs['To Max'].default_value = 1 - each, 1 + each
        nt.links.new(info.outputs['Random'], span.inputs['Value'])
        nt.links.new(span.outputs[0], hsv.inputs['Value'])
        if colour:
            nt.links.new(colour, hsv.inputs['Color'])
        else:
            hsv.inputs['Color'].default_value = (*color, 1)
        colour = hsv.outputs['Color']
    if colour:
        nt.links.new(colour, b.inputs['Base Color'])
    if normal:
        nt.links.new(normal, b.inputs['Normal'])
    return m


def rgb(color):
    """'#e07a3f' or (r, g, b) in 0..1 as seen on screen, turned into the linear values Blender wants."""
    if isinstance(color, str):
        h = color.lstrip('#')
        color = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in color)


def paint(color, finish=CLOTH, each=0, **changes):
    """The material for a colour in the current style; asking twice gives the same one.
    finish: cloth, skin, hair, hard (wood, stone), gloss (eyes, buttons), metal, soft, ground."""
    key = (STYLE.name, str(color), finish, each, tuple(sorted(changes.items())))
    if key not in _made:
        look = {**FINISH[STYLE.name][finish], **changes}
        _made[key] = mat(f'{finish}-{color}', rgb(color), each=each, touched=finish in (CLOTH, SKIN, HAIR), **look)
        _made[key]['finish'] = finish
    return _made[key]


def glass(color='#dff0ff', rough=.04):
    """Clear glass: helmets, bottles, lanterns. The checks look through it."""
    key = ('glass', str(color), rough)
    if key not in _made:
        m = bpy.data.materials.new('glass')     # clear in the middle, shiny at the rim, no dark refraction
        m.use_nodes = True
        nt = m.node_tree
        n, link = nt.nodes, nt.links.new
        n.clear()
        edge, mix, see, shine = (n.new(f'ShaderNode{x}') for x in ('LayerWeight', 'MixShader', 'BsdfTransparent', 'BsdfGlossy'))
        edge.inputs['Blend'].default_value = .18
        see.inputs[0].default_value = (*rgb(color), 1)
        shine.inputs['Roughness'].default_value = rough
        link(edge.outputs['Fresnel'], mix.inputs[0]), link(see.outputs[0], mix.inputs[1]), link(shine.outputs[0], mix.inputs[2])
        link(mix.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0])
        m['clear'] = True
        _made[key] = m
    return _made[key]


def lamp():
    """One material for every bulb and lit window: shapes.glow() and shapes.dim() set each object."""
    if 'lamp' not in _made:
        m = bpy.data.materials.new('lamp')
        m.use_nodes = True
        nt = m.node_tree
        b, info, k = nt.nodes['Principled BSDF'], nt.nodes.new('ShaderNodeObjectInfo'), nt.nodes.new('ShaderNodeMath')
        k.operation = 'MULTIPLY'
        k.inputs[1].default_value = 10
        b.inputs['Roughness'].default_value = .3
        nt.links.new(info.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(info.outputs['Color'], b.inputs['Emission Color'])
        nt.links.new(info.outputs['Alpha'], k.inputs[0])
        nt.links.new(k.outputs[0], b.inputs['Emission Strength'])
        _made['lamp'] = m
    return _made['lamp']


def boil(f, every=3):
    """Clay only: the finger prints on the figures change every few poses, as if they had been touched again. Sets
    stay as they are: nobody touches a wall between two poses."""
    k = (f // every) % 4
    for node in _moving:
        node.inputs['Location'].default_value = (k * .37, k * .21, k * .11)
