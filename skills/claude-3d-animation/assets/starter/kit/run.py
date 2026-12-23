"""Runs inside Blender for scripts/studio.mjs:
blender -b --factory-startup --python-exit-code 1 -P kit/run.py -- '<json job>'
Lines that start with @@ are for studio.mjs."""
import importlib
import json
import os
import random
import sys
import time

import bpy

job = json.loads(sys.argv[sys.argv.index('--') + 1])
sys.path.insert(0, job['project'])
sys.dont_write_bytecode = True
random.seed(7)


def say(**what):
    print('@@' + json.dumps(what), flush=True)


def gpu():
    """The first kind of graphics card Cycles can use here, or None. STUDIO_CPU=1 leaves it to others."""
    if os.environ.get('STUDIO_CPU'):
        return None, 'CPU'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        cards = [d for d in prefs.devices if d.type == kind]
        for d in prefs.devices:
            d.use = d.type == kind
        if cards:
            return kind, cards[0].name
    return None, 'CPU'


def set_up(scene, engine, samples, width, height):
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform, scene.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    if engine == 'eevee':
        for name in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
            try:
                r.engine = name
                break
            except TypeError:
                continue
        scene.eevee.taa_render_samples = samples
        for key, value in (('use_raytracing', True), ('use_shadows', True)):
            if hasattr(scene.eevee, key):
                setattr(scene.eevee, key, value)
        return 'EEVEE', gpu()[1]
    r.engine, r.use_persistent_data = 'CYCLES', True
    kind, card = gpu()
    c = scene.cycles
    c.device = 'GPU' if kind else 'CPU'
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = samples, True, .03
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    if hasattr(c, 'denoising_use_gpu'):
        c.denoising_use_gpu = bool(kind)
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 3, 3, 6
    c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive, c.blur_glossy = 6, False, False, 1
    return kind or 'CPU', card


def render(scene, shot, film):
    os.makedirs(job['out'], exist_ok=True)
    for f in job['poses']:
        path = os.path.join(job['out'], f'{f:04d}.png')
        if job.get('resume') and os.path.exists(path):
            continue
        begin = time.time()
        if begin > job.get('until', begin):
            return say(paused=f)
        shot.pose(f / film['poses'], f)
        scene.frame_set(1)
        scene.render.filepath = path[:-4] + '.part.png'     # a stopped render never leaves half a picture
        bpy.ops.render.render(write_still=True)
        os.replace(scene.render.filepath, path)
        say(pose=f, seconds=round(time.time() - begin, 2))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene, begin = bpy.context.scene, time.time()
    if job['mode'] == 'doctor':
        kind, card = gpu()
        return say(version=bpy.app.version_string, gpu=kind, card=card)
    with open(os.path.join(job['project'], 'film.json'), encoding='utf-8') as file:
        film = json.load(file)
    film.setdefault('poses', 12)
    from kit import style
    style.use_style(film['style'], **film.get('styleChanges', {}))
    r = scene.render
    r.resolution_x, r.resolution_y = job['width'], job['height']
    shot = importlib.import_module(job.get('module') or 'shots.' + job['shot'])
    from kit import check
    scene.view_settings.exposure = getattr(shot, 'EXPOSURE', 0)
    say(built=job['shot'], seconds=round(time.time() - begin, 1), objects=len(bpy.data.objects))
    if job['mode'] == 'check':
        return say(check=check.watch(scene, shot, film['poses'], job['poses']))
    device, card = set_up(scene, job['engine'], job['samples'], *getattr(shot, 'SIZE', (job['width'], job['height'])))
    if job.get('lens'):
        look = scene.camera.data
        keep = job['lens']
        pose = shot.pose

        def wide(t, f):         # the same moment through another lens, for a cover
            pose(t, f)
            look.lens = keep
        shot.pose = wide
    say(device=device, card=card)
    render(scene, shot, film)


main()
