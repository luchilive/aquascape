"""Blender 4.5: actual low-poly meshes, orthographic camera, toon lighting.

Run via build.mjs; no external Python packages. Coordinates: +X is the nose,
-Y is the visible side, +Z is up. All ornamental features are mesh geometry.
"""
import argparse
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Vector

args = argparse.ArgumentParser()
args.add_argument('--manifest', required=True)
args.add_argument('--output', required=True)
args.add_argument('--only', default='')
opts = args.parse_args(sys.argv[sys.argv.index('--') + 1:])
out = Path(opts.output)
out.mkdir(parents=True, exist_ok=True)
catalog = json.loads(Path(opts.manifest).read_text())
MATS = {}


def material(hexcolor):
    if hexcolor in MATS:
        return MATS[hexcolor]
    mat = bpy.data.materials.new(hexcolor)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    diffuse = nodes.new('ShaderNodeBsdfDiffuse')
    diffuse.inputs['Color'].default_value = (1, 1, 1, 1)
    rgb = nodes.new('ShaderNodeShaderToRGB')
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    col = [int(hexcolor[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    # Linear light output; the Standard display transform returns these sRGB hues.
    col = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in col]
    cr = ramp.color_ramp
    cr.elements.remove(cr.elements[1])
    for i, (pos, gain) in enumerate([(0, .65), (.25, .95), (.58, 1.2)]):
        e = cr.elements[0] if i == 0 else cr.elements.new(pos)
        e.position = pos
        e.color = (*[min(1, c * gain) for c in col], 1)
    emission = nodes.new('ShaderNodeEmission')
    output = nodes.new('ShaderNodeOutputMaterial')
    links = mat.node_tree.links
    links.new(diffuse.outputs[0], rgb.inputs[0])
    links.new(rgb.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], emission.inputs[0])
    links.new(emission.outputs[0], output.inputs[0])
    MATS[hexcolor] = mat
    return mat


def mesh(name, verts, faces, colors):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    unique = list(dict.fromkeys(colors))
    for c in unique:
        data.materials.append(material(c))
    for poly, c in zip(data.polygons, colors):
        poly.material_index = unique.index(c)
    return ob


def ball(name, center, radius, color, flatten=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=radius, location=center)
    ob = bpy.context.object
    ob.name = name
    ob.scale.y = flatten
    ob.data.materials.append(material(color))
    return ob


def tube(name, points, radius, color):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 0
    spline = curve.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (*co, 1)
    ob = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(ob)
    curve.materials.append(material(color))
    return ob


def fin(name, points, color, pivot=None):
    # Thin, solid membrane with a ridge and coloured internal fin rays.
    n = len(points)
    verts = [(x, -.014, z) for x, z in points] + [(x, .014, z) for x, z in points]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    ob = mesh(name, verts, faces, [color] * len(faces))
    children = [ob]
    # Subpixel tubes produced isolated flecks after nearest-neighbour reduction.
    # Keep clean solid membranes; the larger species get full-width fin bars.
    if pivot:
        parent = bpy.data.objects.new(name + '-pivot', None)
        bpy.context.collection.objects.link(parent)
        parent.location = pivot
        for child in children:
            child.parent = parent
            child.location = -Vector(pivot)
        return parent
    return ob


def profile(t, look):
    peak = look['belly']
    if t <= peak:
        return max(.015, math.sin(math.pi / 2 * t / peak) ** (.55 + look['head'] * .8))
    return .17 + .83 * math.cos(math.pi / 2 * (t - peak) / (1 - peak)) ** .9


def body_color(id, t, z, angle, sex):
    # Markings live on the model faces, not a 2D paint-over.
    if id in ('neon', 'cardinal'):
        if abs(z - .08) < .34 and .12 < t < .98:
            return '#33d5de'
        if z < -.12 and t > (.48 if id == 'neon' else .14):
            return '#e45343'
        return '#68879a' if z > .15 else '#d2e3e7'
    if id == 'guppy':
        if sex == 'f':
            return '#786345' if z > .15 else '#b3ddba'
        if .45 < t < .83 and z > -.25:
            return '#4279e0' if int(t * 18) % 4 < 2 else '#e45343'
        return '#6ab798' if z > 0 else '#e4ce9b'
    if id == 'cory':
        return '#214c42' if .12 < t < .88 and -.1 < z < .5 else '#b69a69' if z > -.3 else '#e4ce9b'
    if id == 'rasbora':
        return '#142736' if .49 < t < .98 and abs(z) < (.98 - t) * 2.8 else '#f49b3f' if z > -.15 else '#ffd07a'
    if id == 'ancistrus':
        return '#e4ce9b' if int(t * 28) % 5 == 2 and int(angle * 10) % 5 == 2 else '#786345'
    if id == 'angel':
        return '#142736' if any(abs(t - b) < .048 for b in [.15, .46, .74]) else '#d2e3e7'
    if id == 'discus':
        return '#1ba6b7' if .15 < t < .94 and abs(math.sin(t * 48 + z * 5 + math.sin(z * 9))) < .29 else '#bf682d' if z > .2 else '#f49b3f'
    if id == 'piranha':
        return '#e45343' if z < -.22 else '#9fb9c6' if z < .35 else '#426176'
    if id == 'oscar':
        if ((t - .85) / .075) ** 2 + ((z - .08) / .28) ** 2 < 1:
            return '#142736' if ((t - .85) / .045) ** 2 + ((z - .08) / .16) ** 2 < 1 else '#f49b3f'
        return '#bf682d' if .22 < t < .73 and math.sin(t * 40 + z * 5) > .25 else '#42392e'
    if id == 'clown':
        for b in [.2, .55, .91]:
            d = abs(t - b - .035 * math.sin(z * 3))
            if d < .045:
                return '#f2f6e8'
            if d < .075:
                return '#142736'
        return '#f49b3f'
    if id == 'chromis':
        return '#6ab798' if z > 0 else '#a0f2e7'
    if id == 'gramma':
        return '#9865cf' if t < .53 + z * .07 else '#f0d236'
    if id == 'pseudo':
        return '#692e6d' if .05 < t < .26 and .08 < z < .4 else '#ab4197' if z > 0 else '#e26bbb'
    if id == 'yellowtang':
        return '#f2f6e8' if .85 < t < .94 and -.12 < z < .08 else '#f0d236'
    if id == 'bluetang':
        if .3 < t < .98 and -.1 + .3 * math.sin(t * 7) < z < .72:
            # Blue island inside the black surgeon's palette.
            if ((t - .57) / .15) ** 2 + ((z - .38) / .18) ** 2 > 1:
                return '#142736'
        return '#4279e0'
    return '#9fb9c6'


def make_fish(entry):
    sp, sex = entry['species'], entry['variant']
    id, look = sp['id'], sp['look']
    h = look['hgt'] * 1.35
    def x(t): return .84 - 1.35 * t
    def top(t): return h * look['back'] * profile(t, look)
    def bottom(t): return -h * (1 - look['back']) * (min(1, profile(t, look) * 1.25) if look.get('flat') else profile(t, look))
    verts = []
    axial, radial = 64, 24
    for j in range(axial + 1):
        t = j / axial
        p = profile(t, look)
        for i in range(radial):
            angle = 2 * math.pi * i / radial
            z = (top(t) if math.sin(angle) >= 0 else -bottom(t)) * math.sin(angle)
            verts.append((x(t), -max(.018, h * .33) * p * math.cos(angle), z))
    faces, colors = [], []
    for j in range(axial):
        t = (j + .5) / axial
        for i in range(radial):
            a = (i + .5) * 2 * math.pi / radial
            faces.append((j * radial + i, j * radial + (i + 1) % radial, (j + 1) * radial + (i + 1) % radial, (j + 1) * radial + i))
            colors.append(body_color(id, t, math.sin(a), a, sex))
    faces.extend([tuple(range(radial - 1, -1, -1)), tuple(range(axial * radial, (axial + 1) * radial))])
    colors.extend([body_color(id, 0, 0, 0, sex), body_color(id, 1, 0, 0, sex)])
    mesh('body-' + id, verts, faces, colors)
    fincol = {'neon': '#9fb9c6', 'cardinal': '#9fb9c6', 'guppy': '#e45343' if sex == 'm' else '#b69a69', 'cory': '#b69a69', 'rasbora': '#f49b3f', 'ancistrus': '#786345', 'angel': '#d2e3e7', 'discus': '#bf682d', 'piranha': '#426176', 'oscar': '#786345', 'clown': '#f49b3f', 'chromis': '#6ab798', 'gramma': '#f0d236', 'pseudo': '#ab4197', 'yellowtang': '#f0d236', 'bluetang': '#4279e0'}[id]
    moving = []
    for name in ['dors', 'anal']:
        if name not in look:
            continue
        d = look[name]
        a, b, fh = d['a'], d['b'], d['h'] * 1.35
        if id == 'discus':
            fh *= .38
        if id == 'bluetang':
            fh *= .7
        sign = 1 if name == 'dors' else -1
        edge = top if sign == 1 else bottom
        points = [(x(a), edge(a) * .85)]
        for k in range(7):
            q = k / 6
            t = a + (b - a) * q
            rise = math.sin(math.pi * (.12 + .8 * q)) ** .7
            if id == 'angel':
                rise = (1 - q) ** .65
            points.append((x(t), edge(t) + sign * fh * rise))
        points.append((x(b), edge(b) * .85))
        parent = fin(name, points, '#9865cf' if id == 'gramma' else fincol, (x(a), 0, edge(a)))
        moving.append((parent, 'fin'))
        if id == 'angel':
            for bar in [.46, .74]:
                if a < bar < b:
                    q = (bar - a) / (b - a)
                    fin('fin-bar', [(x(bar - .028), edge(bar)), (x(bar - .028), edge(bar) + sign * fh * (1 - q) ** .65), (x(bar + .028), edge(bar) + sign * fh * (1 - q) ** .65), (x(bar + .028), edge(bar))], '#253e50')
    tl = look['tail']
    length = max(.17, tl['len'] * 1.35)
    span = tl['span'] * 1.35 / 2
    if id == 'guppy' and sex == 'm':
        length *= 1.2
        span *= 1.9
    if id == 'guppy' and sex == 'f':
        length *= .65
        span *= .65
    tx = x(1) + .025
    if tl['type'] in ['fork', 'lyre']:
        points = [(tx, 0), (tx - length, span), (tx - length * .63, 0), (tx - length, -span)]
    else:
        points = [(tx, 0), (tx - length * .75, span), (tx - length, span * .65), (tx - length * 1.03, 0), (tx - length, -span * .65), (tx - length * .75, -span)]
    tail = fin('tail', points, '#f0d236' if id == 'bluetang' else fincol, (tx, 0, 0))
    moving.append((tail, 'tail'))
    # Pectoral protrudes from the near side and flaps independently.
    pec = fin('pectoral', [(x(.3), 0), (x(.46), -.1 * 1.35), (x(.53), -.01)], '#ffd07a' if id in ['clown', 'yellowtang'] else '#9fb9c6', (x(.3), -.12, 0))
    pec.location.y = -h * .33 - .025
    moving.append((pec, 'pectoral'))
    if look.get('pelv'):
        d = look['pelv']
        a = d['a']
        fin('pelvic', [(x(a), bottom(a)), (x(a + .2), bottom(a) - d['h'] * 1.35), (x(a + .08), bottom(a))], fincol)
    er = max(1.7 / entry['width'], h * .07)
    ex = x(.135)
    ey = -max(.018, h * .33) * profile(.135, look) - .015
    ez = h * .12
    ball('iris', (ex, ey, ez), er * 1.25, '#e45343' if id in ['angel', 'discus', 'oscar'] else '#e4ce9b')
    ball('pupil', (ex + .005, ey - er * .62, ez), er * .8, '#071622')
    ball('eye-glint', (ex + er * .15, ey - er * 1.15, ez + er * .37), er * .26, '#f2f6e8')
    tube('mouth', [(x(.005) + .01, -.025, -.01), (x(.085), ey * .65, -.025)], .009, '#253e50')
    if look.get('barbels'):
        for i in [-1, 1]:
            tube('barbel', [(x(.015), -.02, bottom(.08)), (x(0) + .08, -.04 + i * .04, bottom(.08) - .09)], .009, '#e4ce9b')
    if id == 'ancistrus':
        for i, t in enumerate([.21, .3, .39, .48, .57, .66, .75, .84]):
            z = (.25 if i % 2 else -.2) * h * profile(t, look)
            near = -h * .33 * profile(t, look) * .9 - .012
            ball('natural-cream-spot', (x(t), near, z), .026, '#e4ce9b', .35)
    return moving, x, h


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES' if False else 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '8'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.fps = 12
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.world = bpy.data.worlds.new('Cool underwater fill')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .1, .14, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .25
    bpy.ops.object.camera_add(location=(0, -8, 0))
    cam = bpy.context.object
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type = 'ORTHO'
    scene.camera = cam
    for name, pos, energy, color, size in [('Top left key', (-3, -4, 6), 500, (1, .94, .82), 4), ('Cool fill', (4, -2, 1), 100, (.45, .72, 1), 5)]:
        bpy.ops.object.light_add(type='AREA', location=pos)
        lamp = bpy.context.object
        lamp.name = name
        lamp.data.energy = energy
        lamp.data.color = color
        lamp.data.shape = 'DISK'
        lamp.data.size = size
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z', 'Y').to_euler()
    return scene


scene = setup()
for entry in catalog:
    id, variant = entry['species']['id'], entry['variant']
    if opts.only and id not in opts.only.split(','):
        continue
    for ob in list(bpy.data.objects):
        if ob.type not in ['CAMERA', 'LIGHT']:
            bpy.data.objects.remove(ob, do_unlink=True)
    moving, x, height = make_fish(entry)
    # Fit the union of every animated pose once: no frame-to-frame crop jitter.
    bpy.context.view_layer.update()
    coords = [ob.matrix_world @ Vector(v) for ob in scene.objects if ob.type in ['MESH', 'CURVE'] for v in ob.bound_box]
    lo_x, hi_x = min(v.x for v in coords), max(v.x for v in coords)
    lo_z, hi_z = min(v.z for v in coords), max(v.z for v in coords)
    width = hi_x - lo_x + .12
    canvas_w = entry['width']
    canvas_h = math.ceil((hi_z - lo_z + .14) / width * (canvas_w - 2)) + 2
    center_x, center_z = (hi_x + lo_x) / 2, (hi_z + lo_z) / 2
    scene.camera.location.x = center_x
    scene.camera.location.z = center_z
    # Blender ortho_scale is the largest sensor dimension.
    scene.camera.data.ortho_scale = width * max(1, canvas_h / canvas_w)
    scene.render.resolution_x = canvas_w * 4
    scene.render.resolution_y = canvas_h * 4
    px_per_unit = canvas_w / width
    meta = {**{k: v for k, v in entry.items() if k != 'species'}, 'id': id, 'height': canvas_h,
            'cx': round(canvas_w / 2 + (.165 - center_x) * px_per_unit),
            'cy': round(canvas_h / 2 + (center_z - height * .12) * px_per_unit),
            'bodyWidth': 1.35 * px_per_unit}
    (out / f'{id}-{variant}.json').write_text(json.dumps(meta, indent=2) + '\n')
    for frame in range(6):
        phase = frame * math.tau / 6
        for ob, kind in moving:
            if kind == 'tail':
                ob.rotation_euler.y = math.sin(phase) * .48
                ob.rotation_euler.z = math.sin(phase) * .1
            elif kind == 'pectoral':
                ob.rotation_euler.z = math.sin(phase + .7) * .24
            else:
                ob.rotation_euler.x = math.sin(phase + 1.1) * .12
        scene.render.filepath = str(out / f'{id}-{variant}-{frame}.png')
        bpy.ops.render.render(write_still=True)
    # Retain the fully editable model, camera, lights and keyed fin animation.
    for frame in range(7):
        phase = frame * math.tau / 6
        for ob, kind in moving:
            ob.rotation_euler.y = math.sin(phase) * (.48 if kind == 'tail' else .08)
            ob.rotation_euler.z = math.sin(phase) * (.1 if kind == 'tail' else .24 if kind == 'pectoral' else 0)
            ob.keyframe_insert(data_path='rotation_euler', frame=frame + 1)
    scene.frame_end = 7
    bpy.ops.wm.save_as_mainfile(filepath=str(out / f'{id}-{variant}.blend'), compress=True)
    print(f'ASSET_DONE {id}/{variant} {canvas_w}x{canvas_h}', flush=True)
