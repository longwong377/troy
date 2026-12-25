"""Pictures of a sculpt from Blender, to judge it by eye: clay or painted, several views on one sheet."""
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'AUTO'
    s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .75, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .35
    return s


def mesh(name, v, f, mat=None, smooth=True, col=None, uv=None):
    """our axes (y up, z forward) to Blender's (z up, -y forward)"""
    m = bpy.data.meshes.new(name)
    w = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    m.vertices.add(len(w))
    m.vertices.foreach_set('co', w.astype(np.float32).ravel())
    f = np.asarray(f)
    m.loops.add(f.size)
    m.loops.foreach_set('vertex_index', f.astype(np.int32).ravel())
    m.polygons.add(len(f))
    m.polygons.foreach_set('loop_start', np.arange(0, f.size, f.shape[1], dtype=np.int32))
    m.polygons.foreach_set('loop_total', np.full(len(f), f.shape[1], np.int32))
    m.update(calc_edges=True)
    if smooth:
        m.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    if col is not None:
        a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype(np.float32).ravel())
    if uv is not None:
        l = m.uv_layers.new(name='uv')
        l.data.foreach_set('uv', uv[f.ravel()].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        m.materials.append(mat)
    return o


def clay(col=(.62, .40, .30), rough=.55, sss=.0, vertex=False):
    m = bpy.data.materials.new('clay')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (1, .35, .2)
        b.inputs['Subsurface Scale'].default_value = .006
    if vertex:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        m.node_tree.links.new(a.outputs[0], b.inputs['Base Color'])
    return m


def light(pos, at, energy, size=.4, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA')
    l.energy, l.size, l.color = energy, size, col
    o = bpy.data.objects.new('l', l)
    p, t = Vector((pos[0], -pos[2], pos[1])), Vector((at[0], -at[2], at[1]))
    o.location = p
    o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)


def shoot(path, pos, at, lens=85, res=(480, 600), samples=24):
    s = bpy.context.scene
    c = bpy.data.cameras.new('c')
    c.lens = lens
    c.clip_start = .01
    o = bpy.data.objects.new('c', c)
    p, t = Vector((pos[0], -pos[2], pos[1])), Vector((at[0], -at[2], at[1]))
    o.location = p
    o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = res
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.filepath = path
    sys.stdout.flush()
    bpy.ops.render.render(write_still=True)


def sheet(paths, out, cols):
    from PIL import Image
    im = [Image.open(p).convert('RGB') for p in paths]
    w, h = im[0].size
    r = (len(im) + cols - 1) // cols
    S = Image.new('RGB', (w * cols, h * r))
    for i, q in enumerate(im):
        S.paste(q, (i % cols * w, i // cols * h))
    S.save(out)
