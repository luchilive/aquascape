"""Original sculpted hardscape. Blender 4.5 / Eevee, no downloaded resources.

Every groove, bore, plate and branch is geometry. Seeds are stable per id/form.
Models are reconstructed from this file; editable .blend files are retained in
.asset-build/props. Materials use the same light-to-cel construction as fish.
"""
import argparse
import bpy
import json
import math
import random
import sys
from pathlib import Path
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--manifest', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
entries = json.loads(Path(args.manifest).read_text())
out = Path(args.output)
out.mkdir(parents=True, exist_ok=True)
MATERIALS = {}


def material(color):
    if color in MATERIALS:
        return MATERIALS[color]
    mat = bpy.data.materials.new(color)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    diffuse = nodes.new('ShaderNodeBsdfDiffuse')
    diffuse.inputs['Color'].default_value = (1, 1, 1, 1)
    light = nodes.new('ShaderNodeShaderToRGB')
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    cr = ramp.color_ramp
    cr.elements.remove(cr.elements[1])
    rgb = [int(color[i:i + 2], 16) / 255 for i in [1, 3, 5]]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    for i, (position, gain) in enumerate([(0, .3), (.19, .62), (.42, 1), (.73, 1.35)]):
        e = cr.elements[0] if i == 0 else cr.elements.new(position)
        e.position = position
        e.color = (*[min(1, v * gain) for v in linear], 1)
    emit = nodes.new('ShaderNodeEmission')
    output = nodes.new('ShaderNodeOutputMaterial')
    links = mat.node_tree.links
    links.new(diffuse.outputs[0], light.inputs[0])
    links.new(light.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], emit.inputs[0])
    links.new(emit.outputs[0], output.inputs[0])
    MATERIALS[color] = mat
    return mat


def mesh(name, verts, faces, color):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material(color))
    return ob


def stone(name, center, scale, rng, color, angular=True, layers=6, lobes=11, form=None):
    """Layered radial solid: coherent strata, flat contact and uneven crown."""
    verts = []
    shift = rng.uniform(-.22, .22)
    phases = [rng.uniform(-.12, .12) for _ in range(lobes)]
    for j in range(layers + 1):
        t = j / layers
        width = .77 + .26 * math.sin(t * math.pi) - .46 * t ** 3
        step = (.055 if angular else .018) * (1 if j % 2 else -1)
        for k in range(lobes):
            a = math.tau * k / lobes
            r = width + phases[k] + step
            crown = .12 * math.sin(a * 2 + .9)
            lean = shift * t
            if form is not None:
                crown = [.28 * math.cos(a + .8), -.26 + .5 * abs(math.cos(a)), .32 * math.cos(a - .8), .22 * math.sin(a * 3 + .7)][form]
                lean += [-.24, .12, .32, -.18][form] * t * t
                r += [.04, -.04, -.1, .07][form] * math.cos(a * 2) * t
            z = t * (1 + (crown if j == layers else crown * t * .6))
            verts.append((center[0] + scale[0] * (math.cos(a) * r + lean),
                          center[1] + scale[1] * math.sin(a) * r,
                          center[2] + scale[2] * z))
    faces = []
    for j in range(layers):
        for k in range(lobes):
            a, b = j * lobes + k, j * lobes + (k + 1) % lobes
            faces.append((a, b, b + lobes, a + lobes))
    faces.append(tuple(range(lobes - 1, -1, -1)))
    # Sloped cap facets meet at an off-centre crown rather than a flat cylinder.
    peak_x = shift + ([-.35, 0, .35, -.25][form] if form is not None else 0)
    peak_z = [1.12, .68, 1.22, .97][form] if form is not None else 1.06
    verts.append((center[0] + peak_x * scale[0], center[1], center[2] + scale[2] * peak_z))
    peak = len(verts) - 1
    for k in range(lobes):
        faces.append((layers * lobes + k, layers * lobes + (k + 1) % lobes, peak))
    return mesh(name, verts, faces, color)


def ellipsoid(name, center, scale, color, subdivisions=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=1, location=center)
    ob = bpy.context.object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if color:
        ob.data.materials.append(material(color))
    return ob


def bore(ob, center, radius, depth, stretch=1):
    """Through-bore / recessed pore cut in the visible face (axis Y)."""
    cutter = ellipsoid('temporary-carving-tool', center, (radius, depth, radius * stretch), None)
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new('Original carved cavity', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = cutter
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def tube(name, points, radii, color, sides=8):
    verts, faces = [], []
    points = [Vector(p) for p in points]
    for i, (p, r) in enumerate(zip(points, radii)):
        tangent = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
        tangent.normalize()
        normal = tangent.cross(Vector((0, 1, 0)))
        if normal.length < .01:
            normal = tangent.cross(Vector((1, 0, 0)))
        normal.normalize()
        other = tangent.cross(normal).normalized()
        for k in range(sides):
            a = math.tau * k / sides
            v = p + (normal * math.cos(a) + other * math.sin(a)) * r
            verts.append(tuple(v))
    for i in range(len(points) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.extend([tuple(range(sides - 1, -1, -1)), tuple(range((len(points) - 1) * sides, len(points) * sides))])
    return mesh(name, verts, faces, color)


def surface_line(ob, path, color, radius, name='mineral vein'):
    """Ray-project an original mineral/bark ribbon onto the sculpted surface."""
    points = []
    inv = ob.matrix_world.inverted()
    for x, z in path:
        start = inv @ Vector((x, -5, z))
        direction = (inv.to_3x3() @ Vector((0, 1, 0))).normalized()
        hit, loc, _, _ = ob.ray_cast(start, direction)
        if hit:
            p = ob.matrix_world @ loc
            p.y -= .012
            points.append(tuple(p))
    if len(points) >= 2:
        tube(name, points, [radius] * len(points), color, 5)


def rocks(id, shape, rng):
    colors = {'dragon':'#baa17a', 'limestone':'#e8d7af', 'seiryu':'#7d8b8d', 'lava':'#505a60',
              'slate':'#505a60', 'liverock':'#baa17a', 'dryrock':'#e8d7af'}
    color = colors[id]
    if id == 'slate':
        # Off-axis slabs with visible thickness, stepped ledges and chipped ends.
        for j in range(5 + shape % 2):
            z = j * .16
            ob = stone('laminated-slate', ((j % 2) * .08 - .04, (j % 3) * .04, z),
                       (1 - j * .055, .38, .13), rng, color, True, 2, 9)
            ob.rotation_euler.z = (shape - 1.5) * .07 + j * .025
        return
    if id in ['liverock', 'dryrock']:
        # Three fused-looking limestone lobes, with large, silhouette-readable
        # bored refuges. Stable forms are shared by wet/dry rock, crusts differ.
        body = stone('reef-carbonate', (0, 0, 0), (.95, .53, 1.05), rng, color, False, 6, 14, shape)
        for cx, cz, r in [(-.28, .4, .18), (.32, .62, .15), (0, .87, .12)]:
            bore(body, (cx + (shape - 1.5) * .04, -.12, cz), r, .9, .8)
        for i in range(9):
            a = math.tau * i / 9
            ellipsoid('carbonate-lobe', (.72 * math.cos(a), .32 * math.sin(a), .15 + (i % 3) * .19),
                      (.25, .21, .22), color, 1)
        if id == 'liverock':
            # Contiguous calcifying-algae crust, not single-pixel confetti.
            for i, (x, z) in enumerate([(-.52, .22), (-.34, .68), (.27, .23), (.46, .74), (.02, 1.02)]):
                start = Vector((x, -5, z))
                hit, loc, normal, _ = body.ray_cast(start, Vector((0, 1, 0)))
                if hit:
                    p = loc + Vector((0, -.024, 0))
                    ellipsoid('coralline-encrustation', p, (.17, .055, .13), ['#855577','#b87c9b','#e4b7c7'][i % 3], 2)
        return
    # Distinct primary silhouettes and fracture directions per form.
    silhouettes = [(1, .52, 1.1), (.83, .57, 1.32), (1.05, .49, .85), (.9, .63, 1.16)]
    sx, sy, sz = silhouettes[shape]
    if id == 'limestone':
        ob = stone('weathered-limestone', (0, 0, 0), (sx, sy, sz), rng, color, False, 7, 16, shape)
        for i in range(3):
            surface_line(ob, [(-.7 + k * .2, .24 + i * .23 + math.sin(k * .8 + i) * .04) for k in range(8)], '#baa17a', .012, 'sedimentary seam')
    elif id == 'seiryu':
        ob = stone('seiryu-cleaved-mass', (0, 0, 0), (sx, sy, sz), rng, color, True, 5, 9, shape)
        for i in range(3):
            surface_line(ob, [(-.8 + k * .18, .16 + i * .27 + k * .025 + .04 * math.sin(k * 1.7 + shape)) for k in range(10)], '#d2e3e7', .017, 'white calcite vein')
        stone('seiryu-foot', (.51, -.06, 0), (.38, .35, .37), rng, '#505a60', True, 3, 8)
    elif id == 'dragon':
        ob = stone('ochre-weathered-dragon', (0, 0, 0), (sx, sy, sz), rng, color, True, 7, 12, shape)
        for i in range(7):
            x = -.58 + (i % 3) * .48 + rng.uniform(-.05, .05)
            z = .22 + (i // 3) * .3
            # Elongated weathering channels, broad enough to survive 16px art.
            bore(ob, (x, -.4, z), .085 + rng.random() * .025, .24, 1.7)
        for i in range(3):
            surface_line(ob, [(-.65 + k * .19, .24 + i * .27 + .06 * math.sin(k + i)) for k in range(8)], '#5c4c39', .01, 'ochre fracture')
    elif id == 'lava':
        ob = stone('vesicular-basalt', (0, 0, 0), (sx, sy, sz), rng, color, True, 5, 14, shape)
        for i in range(12):
            x = -.63 + (i % 4) * .41 + rng.uniform(-.05, .05)
            z = .16 + (i // 4) * .3 + rng.uniform(-.03, .03)
            bore(ob, (x, -.4, z), .085 + rng.random() * .04, .23, .85)
    else:
        raise ValueError(id)


def wood(id, shape, rng):
    if id == 'mopani':
        # Dark heartwood and pale exposed sapwood follow the same twisted trunk.
        paths = [
            [(-1, .04, .08), (-.62, -.04, .19), (-.3, .04, .46), (.1, 0, .49), (.65, .05, .32)],
            [(-.88, 0, .13), (-.53, .05, .25), (-.2, 0, .33), (.26, -.05, .47), (.86, 0, .38)],
            [(-.94, .03, .13), (-.48, 0, .3), (0, -.03, .26), (.46, .06, .48), (.92, 0, .32)]
        ]
        path = paths[shape]
        trunk = tube('mopani-dark-heartwood', path, [.19,.25,.24,.18,.07], '#62412d', 12)
        # A broad coherent sapwood strip reveals the bicolour grain.
        tube('mopani-pale-sapwood', [(x,y-.16,z+.1) for x,y,z in path], [.085,.12,.1,.065,.015], '#c29963', 8)
        for i, sign in enumerate([-1, 1, 1]):
            p = path[i + 1]
            end = (p[0] + sign * .18, p[1] + .1, p[2] + .54 + shape * .08)
            tube('mopani-stump', [p, (p[0] + sign * .16, p[1], p[2] + .28), end], [.14,.085,.025], '#62412d', 9)
        # Explicit longitudinal grain grooves and knots, never noise speckles.
        for off in [-.07,.03]:
            tube('mopani-grain', [(x,y-.2,z+off) for x,y,z in path], [.012]*len(path), '#34251f', 5)
        ellipsoid('mopani-knot', (-.28,-.23,.42), (.12,.035,.075), '#34251f', 2)
    elif id == 'mangrove':
        apex = [(-.22,.08,1.2),(.4,.08,1.2),(-.28,.08,1.35)][shape]
        tube('mangrove-trunk', [(-.1+shape*.1,.12,.18), (.12,.08,.56), apex, (apex[0]+.13,.04,apex[2]+.22)], [.17,.18,.11,.025], '#926341', 10)
        # Splayed aerial prop roots form readable negative-space archways.
        endpoints = [[(-1,-.12,.02),(-.57,-.4,.02),(.58,-.38,.02),(1,.05,.02)],
                     [(-1.1,-.1,.02),(-.8,-.4,.02),(.2,-.38,.02),(.85,.05,.02)],
                     [(-.85,-.12,.02),(-.35,-.4,.02),(.8,-.38,.02),(1.2,.05,.02)]][shape]
        for i, end in enumerate(endpoints):
            x,y,z=end
            path=[(apex[0],apex[1],apex[2]-.1*(i%2)),(x*.42+apex[0]*.3,y*.4,.65+shape*.04),(x*.8,y*.9,.2),end]
            tube('mangrove-aerial-root', path, [.095,.075,.05,.025], '#926341', 8)
            tube('mangrove-bark-ridge', [(a-.025,b-.05,c) for a,b,c in path], [.022,.018,.012,.008], '#c29963', 6)
        tube('mangrove-fork', [apex,(-.2,.06,1.43),(-.45,.02,1.57)], [.09,.055,.014], '#926341', 8)
    elif id == 'driftwood':
        # Weathered, smoothly tapered horizontal branch and a lifted fork.
        path=[(-1,.03,.13),(-.66,-.02,.18),(-.25,.04,.22),(.15,0,.32),(.62,.06,.24),(1,.03,.17)]
        if shape == 1:
            path=[(x,y,z+.12*math.sin((x+1)*2)) for x,y,z in path]
        if shape == 2:
            path=[(x,y,z+.1*x*x) for x,y,z in path]
        tube('water-worn-driftwood', path, [.11,.18,.17,.13,.075,.018], '#baa17a', 14)
        branch=[path[2],(-.08,.04,.55),(.24,.08,.75+shape*.06),(.56,.08,.77)]
        tube('driftwood-lifted-fork', branch, [.1,.075,.04,.008], '#baa17a', 12)
        for i in [-1,0,1]:
            line=[(x,y-.12,z+i*.035) for x,y,z in path[:-1]]
            tube('driftwood-grain',line,[.012]*len(line),'#8c7150',5)
        # Broad water-polished highlight on the upper-left edge.
        tube('driftwood-worn-edge', [(x,y-.055,z+.08) for x,y,z in path[:-1]], [.018,.03,.025,.02,.008], '#e8d7af', 7)
    else:
        raise ValueError(id)


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine='BLENDER_EEVEE_NEXT'
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.color_depth='8'
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.world=bpy.data.worlds.new('Amazonian cool fill')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.025,.06,.08,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.15
    bpy.ops.object.camera_add(location=(0,-12,4.2))
    cam=bpy.context.object
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    scene.camera=cam
    for name,pos,energy,color,size in [('Underwater top-left key',(-4,-6,8),900,(1,.9,.72),4),('Cool soft fill',(5,-3,3),130,(.4,.7,1),5)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.name=name
        lamp.data.energy=energy
        lamp.data.color=color
        lamp.data.shape='DISK'
        lamp.data.size=size
        lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
    return scene


scene=setup()
right=Vector((1,0,0))
up=scene.camera.rotation_euler.to_matrix() @ Vector((0,1,0))
forward=scene.camera.rotation_euler.to_matrix() @ Vector((0,0,1))
groups={}
for entry in entries:
    groups.setdefault((entry['id'],entry['shape']),[]).append(entry)
for (id,shape),sizes in groups.items():
    for ob in list(bpy.data.objects):
        if ob.type not in ['CAMERA','LIGHT']:
            bpy.data.objects.remove(ob,do_unlink=True)
    rng=random.Random(sum((i+1)*ord(c) for i,c in enumerate(id))*997+shape*7919)
    if sizes[0]['kind']=='rock': rocks(id,shape,rng)
    else: wood(id,shape,rng)
    bpy.context.view_layer.update()
    objects=[ob for ob in scene.objects if ob.type=='MESH']
    root=bpy.data.objects.new('Original model / '+id+'/'+str(shape),None)
    bpy.context.collection.objects.link(root)
    for ob in objects:
        ob.parent=root
    for entry in sizes:
        root.scale=(1,1,1)
        target=entry['worldHeight']/entry['worldWidth']
        # Match projected proportions to the immutable cm dimensions from data.
        for _ in range(8):
            bpy.context.view_layer.update()
            coords=[ob.matrix_world @ Vector(v) for ob in objects for v in ob.bound_box]
            xs=[p.dot(right) for p in coords]
            ys=[p.dot(up) for p in coords]
            ratio=(max(ys)-min(ys))/(max(xs)-min(xs))
            root.scale.z*=target/ratio
        bpy.context.view_layer.update()
        coords=[ob.matrix_world @ Vector(v) for ob in objects for v in ob.bound_box]
        xs=[p.dot(right) for p in coords]
        ys=[p.dot(up) for p in coords]
        span=max(xs)-min(xs)
        midx,midy=(max(xs)+min(xs))/2,(max(ys)+min(ys))/2
        w,h=entry['width'],entry['height']
        scene.camera.location=right*midx+up*midy+forward*12
        scene.camera.data.ortho_scale=span*max(w,h)/(w-6)
        scene.render.resolution_x=w*4
        scene.render.resolution_y=h*4
        scene.render.filepath=str(out/(id+'-'+entry['variant']+'.png'))
        bpy.ops.render.render(write_still=True)
        (out/(id+'-'+entry['variant']+'.json')).write_text(json.dumps(entry,indent=2)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(id+'-form-'+str(shape)+'.blend')),compress=True)
    print('PROP_DONE',id,shape,flush=True)
