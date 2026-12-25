#!/usr/bin/env python3
"""
Builds public/assets/body.bin: the human anatomy used by every character in KLEOS.

The people are sculpted by our own code in tools/human (skulls, muscles, faces, hands), in Blender's Python:

    python3.13 -m venv .venv && .venv/bin/pip install bpy numpy scipy scikit-image numba meshoptimizer trimesh embreex pillow
    .venv/bin/python tools/human/make.py        # sculpt: about a minute
    .venv/bin/python tools/build_body.py        # cut, weigh, pack

What comes out:
  * one shared topology, pre-sliced along ten anatomical cut planes so any limb can be severed on any body
  * hidden "cap" triangles that close both sides of every cut
  * body shapes, faces, expressions and hand grips as vertex data over that one topology
  * four levels of detail that only differ in their index buffers
  * a 26 bone skeleton with twist bones, in which every bone has identity rotation in the bind pose
"""
import collections
import ctypes
import json
import os
import struct
import sys

import meshoptimizer as mo
import numpy as np
import trimesh

# The PyPI binding leaves argtypes unset for the attribute-aware simplifier, so size_t arguments get truncated. Declare them.
_pu, _pf, _sz = ctypes.POINTER(ctypes.c_uint), ctypes.POINTER(ctypes.c_float), ctypes.c_size_t
_fn = sys.modules['meshoptimizer.simplifier'].lib.meshopt_simplifyWithAttributes
_fn.argtypes = [_pu, _pu, _sz, _pf, _sz, _sz, _pf, _sz, _pf, _sz, ctypes.POINTER(ctypes.c_ubyte), _sz, ctypes.c_float, ctypes.c_uint, _pf]
_fn.restype = _sz

D = np.load('tools/.cache/human.npz')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/assets/body.bin'
rng = np.random.default_rng(7)
BONES = [(b, p) for b, p in (
    ('pelvis', None), ('spine1', 'pelvis'), ('spine2', 'spine1'), ('spine3', 'spine2'), ('neck', 'spine3'), ('head', 'neck'),
    ('clavL', 'spine3'), ('uarmL', 'clavL'), ('uarmRollL', 'uarmL'), ('farmL', 'uarmL'), ('farmRollL', 'farmL'), ('handL', 'farmL'),
    ('clavR', 'spine3'), ('uarmR', 'clavR'), ('uarmRollR', 'uarmR'), ('farmR', 'uarmR'), ('farmRollR', 'farmR'), ('handR', 'farmR'),
    ('thighL', 'pelvis'), ('calfL', 'thighL'), ('footL', 'calfL'), ('toeL', 'footL'), ('thighR', 'pelvis'), ('calfR', 'thighR'), ('footR', 'calfR'), ('toeR', 'footR'))]
BI = {b[0]: i for i, b in enumerate(BONES)}
BODIES = ('soldier', 'hero', 'giant', 'elder', 'woman', 'amazon')
FACES = [(str(n),) for n in D['faces']]
EXPR = ('shout', 'pain', 'dead')
ref = D['b_soldier_v']
BASE = ref
tris = D['F'].astype(int)
J = {b[0]: D['b_soldier_j'][i] for i, b in enumerate(BONES)}

# Virtual vertices: every vertex of the final mesh is a small weighted sum of base mesh vertices, so any shape can be evaluated on it.
virt = [[(i, 1.0)] for i in range(len(BASE))]


def lerp_vert(a, b, t):
    c = collections.defaultdict(float)
    for i, w in virt[a]:
        c[i] += w * (1 - t)
    for i, w in virt[b]:
        c[i] += w * t
    virt.append(list(c.items()))
    return len(virt) - 1


def evalv(v):
    out = np.zeros((len(virt), 3))
    for k, lst in enumerate(virt):
        if len(lst) == 1:
            out[k] = v[lst[0][0]]
        else:
            for i, w in lst:
                out[k] += v[i] * w
    return out


SEG = ['chest', 'hips', 'head', 'uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR']
SI = {s: i for i, s in enumerate(SEG)}

def between(a, b, t):
    return a * (1 - t) + b * t


_n = lambda a: a / np.linalg.norm(a)
# name: (point, normal from proximal to distal, radius limit, proximal segment, distal segment)
CUTS = collections.OrderedDict()
CUTS['neck'] = (between(J['neck'], J['head'], 0.24), _n(J['head'] - J['neck'] + np.array([0, .025, 0.0])), .13, 'chest', 'head')
CUTS['waist'] = (between(J['spine1'], J['spine2'], 0.55), np.array([0, 1.0, 0]), .24, 'hips', 'chest')
for S in 'LR':
    CUTS[f'shoulder{S}'] = (between(J[f'uarm{S}'], J[f'farm{S}'], 0.40), _n(J[f'farm{S}'] - J[f'uarm{S}']), .10, 'chest', f'uarm{S}')
    CUTS[f'elbow{S}'] = (between(J[f'farm{S}'], J[f'hand{S}'], 0.24), _n(J[f'hand{S}'] - J[f'farm{S}']), .085, f'uarm{S}', f'farm{S}')
    CUTS[f'hip{S}'] = (between(J[f'thigh{S}'], J[f'calf{S}'], 0.46), _n(J[f'calf{S}'] - J[f'thigh{S}']), .135, 'hips', f'thigh{S}')
    CUTS[f'knee{S}'] = (between(J[f'calf{S}'], J[f'foot{S}'], 0.20), _n(J[f'foot{S}'] - J[f'calf{S}']), .11, f'thigh{S}', f'shin{S}')

print('cutting...')
P = evalv(ref)
barrier = set()
cut_loops = {}
for name, (pt, nrm, rad, prox, dist) in CUTS.items():
    d = (P - pt) @ nrm
    # snap vertices that are almost on the plane, to avoid slivers
    d[np.abs(d) < .0008] = .0008
    near = np.linalg.norm(P - pt, axis=1) < rad
    edge_new = {}
    new_tris, seg_edges = [], []

    def cut_edge(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in edge_new:
            t = d[k[0]] / (d[k[0]] - d[k[1]])
            edge_new[k] = lerp_vert(k[0], k[1], t)
        return edge_new[k]

    for t in tris:
        s = d[t] > 0
        if near[t].all() and s.any() and not s.all():
            i = [k for k in range(3) if s[k] != s[(k + 1) % 3] and s[k] != s[(k + 2) % 3]][0]
            a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            ab, ac = cut_edge(a, b), cut_edge(a, c)
            new_tris += [(a, ab, ac), (ab, b, c), (ab, c, ac)]
            seg_edges.append((ab, ac) if s[i] else (ac, ab))
        else:
            new_tris.append(tuple(t))
    tris = np.array(new_tris)
    P = evalv(ref)
    # order the loop
    nxt = {}
    adj = collections.defaultdict(list)
    for a, b in seg_edges:
        adj[a].append(b)
        adj[b].append(a)
    start = seg_edges[0][0]
    loops, seen = [], set()
    for st in list(adj):
        if st in seen:
            continue
        loop, cur, prev = [st], st, None
        seen.add(st)
        while True:
            cand = [x for x in adj[cur] if x != prev and x not in seen]
            if not cand:
                break
            prev, cur = cur, cand[0]
            loop.append(cur)
            seen.add(cur)
        loops.append(loop)
    loops.sort(key=len, reverse=True)
    cut_loops[name] = loops[0]
    for e in seg_edges:
        barrier.add((min(e), max(e)))
    print(f'  {name:10s} loop {len(loops[0])} verts, {len(loops)} loop(s)')

# Flood fill segments: triangles joined across any edge that is not a cut edge
edge_t = collections.defaultdict(list)
for ti, t in enumerate(tris):
    for k in range(3):
        a, b = t[k], t[(k + 1) % 3]
        e = (min(a, b), max(a, b))
        if e not in barrier:
            edge_t[e].append(ti)
nb = [[] for _ in tris]
for e, l in edge_t.items():
    for a in l:
        for b in l:
            if a != b:
                nb[a].append(b)
seg = np.full(len(tris), -1)
cent = P[tris].mean(1)
SEED = dict(chest=np.array([0, 1.33, .1]), hips=np.array([0, .97, -.12]), head=np.array([0, 1.79, .05]))
for S in 'LR':
    SEED[f'uarm{S}'] = between(J[f'uarm{S}'], J[f'farm{S}'], 0.8)
    SEED[f'farm{S}'] = J[f'hand{S}']
    SEED[f'thigh{S}'] = between(J[f'thigh{S}'], J[f'calf{S}'], 0.85)
    SEED[f'shin{S}'] = J[f'foot{S}']
for name, p in SEED.items():
    seed = np.argmin(np.linalg.norm(cent - p, axis=1))
    stack = [seed]
    seg[seed] = SI[name]
    while stack:
        t = stack.pop()
        for n in nb[t]:
            if seg[n] < 0:
                seg[n] = SI[name]
                stack.append(n)
# Anything disconnected (inner mouth etc) belongs to the head
seg[seg < 0] = SI['head']
print('  segment triangles', {s: int((seg == i).sum()) for s, i in SI.items()})

# --------------------------------------------------------------------------------------------
# Final vertex table: vertices duplicated per segment; plus eyes, teeth and caps
# --------------------------------------------------------------------------------------------
vert_key, verts = {}, []  # verts: dict(src virtual id, seg, capOther, kind)


def add_vert(src, sg, cap=255, kind=0, capuv=(0, 0), capn=None):
    k = (src, sg, cap, kind, capuv)
    if k not in vert_key:
        vert_key[k] = len(verts)
        verts.append(dict(src=src, seg=sg, cap=cap, kind=kind, capuv=capuv, capn=capn))
    return vert_key[k]


KIND_SKIN, KIND_CAP, KIND_EYE, KIND_TEETH, KIND_TONGUE = 0, 1, 2, 3, 4
faces = []
for t, s in zip(tris, seg):
    faces.append([add_vert(i, s) for i in t])
n_skin_faces = len(faces)

for name, kind in (('upper', KIND_TEETH), ('lower', KIND_TEETH), ('tongue', KIND_TONGUE), ('eyeL', KIND_EYE), ('eyeR', KIND_EYE)):
    faces += [[add_vert(i, SI['head'], 255, kind) for i in f] for f in D['f_' + name]]
n_extra_faces = len(faces)

CAPN = {}
for ci, (name, (pt, nrm, rad, prox, dist)) in enumerate(CUTS.items()):
    loop = cut_loops[name]
    c = P[loop].mean(0)
    # orientation of the loop about the normal
    area = sum(np.dot(np.cross(P[loop[i]] - c, P[loop[(i + 1) % len(loop)]] - c), nrm) for i in range(len(loop)))
    if area < 0:
        loop = loop[::-1]
    n = len(loop)
    avg = collections.defaultdict(float)
    for v in loop:
        for i, w in virt[v]:
            avg[i] += w / n
    virt.append(list(avg.items()))
    centre = len(virt) - 1
    rings = [loop]
    for r in (0.72, 0.36):
        ring = []
        for v in loop:
            ring.append(lerp_vert(v, centre, 1 - r))
        rings.append(ring)
    radii = [1.0, 0.72, 0.36]
    for own, other, flip in ((SI[prox], SI[dist], False), (SI[dist], SI[prox], True)):
        idx = []
        for ring, r in zip(rings, radii):
            idx.append([add_vert(v, own, other, KIND_CAP, (round(r, 3), round(i / n, 4)), (ci, -1 if flip else 1)) for i, v in enumerate(ring)])
        cc = add_vert(centre, own, other, KIND_CAP, (0.0, 0.0), (ci, -1 if flip else 1))
        for a, b in zip(idx[:-1], idx[1:]):
            for i in range(n):
                j = (i + 1) % n
                q = [(a[i], a[j], b[j]), (a[i], b[j], b[i])]
                faces += [list(x[::-1]) if flip else list(x) for x in q]
        for i in range(n):
            j = (i + 1) % n
            t = (idx[-1][i], idx[-1][j], cc)
            faces.append(list(t[::-1]) if flip else list(t))
faces = np.array(faces)
N = len(verts)
print(f'final mesh: {N} verts, {len(faces)} tris (skin {n_skin_faces})')
src = np.array([v['src'] for v in verts])
vseg = np.array([v['seg'] for v in verts])
vcap = np.array([v['cap'] for v in verts])
vkind = np.array([v['kind'] for v in verts])

# Sparse evaluation matrix from base mesh to final mesh
rows, cols, vals = [], [], []
for k, s in enumerate(src):
    for i, w in virt[s]:
        rows.append(k)
        cols.append(i)
        vals.append(w)
rows, cols, vals = np.array(rows), np.array(cols), np.array(vals)


def E(v):
    out = np.zeros((N,) + v.shape[1:])
    np.add.at(out, rows, v[cols] * (vals[:, None] if v.ndim > 1 else vals))
    return out


def final_normals(n):
    n = E(n)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    # caps use the plane normal of the cut
    for k in np.nonzero(vkind == KIND_CAP)[0]:
        ci, sg = verts[k]['capn']
        n[k] = list(CUTS.values())[ci][1] * sg
    return n


# --------------------------------------------------------------------------------------------
# Skin weights: the sculpt knows which part made every bit of skin; teeth and eyes ride on the head
# --------------------------------------------------------------------------------------------
W = np.zeros((len(BASE), len(BONES)))
W[:len(D['W'])] = D['W']
W[len(D['W']):, BI['head']] = 1
FW = E(W)
top = np.argsort(-FW, axis=1)[:, :4]
tw = np.take_along_axis(FW, top, 1)
tw /= tw.sum(1, keepdims=True)
tq = np.floor(tw * 255 + 0.5).astype(int)
tq[:, 0] += 255 - tq.sum(1)
top[tq == 0] = 0

# --------------------------------------------------------------------------------------------
# Zones (what armour can hide) and painted masks
# --------------------------------------------------------------------------------------------
ZONES = ['none', 'scalp', 'face', 'neck', 'torso', 'hips', 'uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']
ZI = {z: i for i, z in enumerate(ZONES)}
dom = FW.argmax(1)
zone = np.zeros(N, int)
B2Z = {'pelvis': 'hips', 'spine1': 'torso', 'spine2': 'torso', 'spine3': 'torso', 'clavL': 'torso', 'clavR': 'torso', 'neck': 'neck', 'head': 'face'}
for S in 'LR':
    B2Z |= {f'uarm{S}': f'uarm{S}', f'uarmRoll{S}': f'uarm{S}', f'farm{S}': f'farm{S}', f'farmRoll{S}': f'farm{S}', f'hand{S}': f'hand{S}',
            f'thigh{S}': f'thigh{S}', f'calf{S}': f'shin{S}', f'foot{S}': f'foot{S}', f'toe{S}': f'foot{S}'}
for i, b in enumerate(BONES):
    zone[dom == i] = ZI[B2Z[b[0]]]
# whatever shows inside the neck of a tunic belongs to the neck, and is never drawn in under the cloth
_p = E(BASE)
zone[(np.hypot(_p[:, 0] / .150, (_p[:, 2] - .036) / .125) < 1) & (_p[:, 1] > 1.36) & (zone == ZI['torso'])] = ZI['neck']

# Head coordinates, in millimetres from between the pupils of the first man
Q = E(D['q'])
x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]
theta = np.arctan2(Q[:, 0], z + 92)  # 0 = straight ahead, + = character's left
isHead = vseg == SI['head']


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# hairline: high on the brow, sweeping down in front of the ear, round to the nape
at = np.abs(theta)
hairline = np.interp(at, [0, .35, .62, .82, 1.0, 1.18, 1.34, 1.5, 1.75, 2.1, 2.6, 3.14], [66, 70, 66, 52, 30, 12, -2, 6, 0, -38, -62, -68])
scalp = np.clip((y - hairline + 17) / 40, 0, 1) * isHead  # a slope, so that the shader can put a soft, uneven edge on it
beardtop = np.interp(at, [0, .14, .26, .36, .50, .70, .95, 1.15, 1.32, 1.46], [-82, -81, -72, -62, -56, -50, -38, -18, 2, -90])
beard = smooth(8, -6, y - beardtop) * smooth(1.50, 1.40, at) * smooth(-130, -104, y) * isHead
mous = np.exp(-((y + 56.0 + 9 * (x / 27) ** 2) / 5.2) ** 2) * smooth(35, 25, x) * (z > -12) * isHead
beard = np.maximum(beard, mous)
lips_f = E(D['lips'])
beard *= (1 - np.clip(lips_f * 1.5, 0, 1))
# height above or below the line of the eyebrow, which follows the ridge of bone over the eye; the shader draws the hairs
browline = np.interp(x, [0, 8, 18, 30, 42, 50, 57], [15.5, 16.5, 18.5, 21, 20, 15.5, 9])
brow = np.clip(0.5 + (y - browline) / 36, 0, 1) * (z > -36) * isHead
zone[(scalp > 0.5) & isHead] = ZI['scalp']
lids_f, nails_f, mouth_f = E(D['lids']), E(D['nails']), E(D['mouth'])

# --------------------------------------------------------------------------------------------
# Bodies, faces and expressions
# --------------------------------------------------------------------------------------------
body_out, joints_out, grips_out = [], [], []
for name in BODIES:
    a, g = E(D[f'b_{name}_v']), E(D[f'b_{name}_g'])
    body_out.append((a, final_normals(D[f'b_{name}_n']), g - a, final_normals(D[f'b_{name}_gn'])))
    joints_out.append(D[f'b_{name}_j'])
    grips_out.append(D[f'b_{name}_grip'])
    print(f'  {name:8s} height {np.ptp(a[:, 1]):.3f} m, shoulder width {abs(D[f"b_{name}_j"][BI["uarmL"]][0]) * 2:.3f}')
nk = CUTS['neck']
fade = smooth(.0015, .020, (E(ref) - nk[0]) @ nk[1]) * isHead
n_ref = body_out[0][1]
face_out = []
for (name,) in FACES:
    n1 = final_normals(D[f'f_{name}_n'])
    nn = n_ref * (1 - fade[:, None]) + n1 * fade[:, None]
    face_out.append((E(D[f'f_{name}_d']) * fade[:, None], nn / np.linalg.norm(nn, axis=1, keepdims=True)))
expr_out = [E(D[f'e_{e}']) * fade[:, None] for e in EXPR]
for k, d in zip(EXPR, expr_out):
    print('  ', k, 'max displacement mm', round(float(np.abs(d).max() * 1000), 1))

# --------------------------------------------------------------------------------------------
# Ambient occlusion in the bind pose
# --------------------------------------------------------------------------------------------
print('ambient occlusion...')
vr, nr = body_out[0][0], body_out[0][1]
vis_faces = faces[:n_extra_faces]
mesh = trimesh.Trimesh(vr, vis_faces, process=False)
from trimesh.ray.ray_pyembree import RayMeshIntersector  # noqa: E402

rt = RayMeshIntersector(mesh)
K = 96
u1, u2 = rng.random(K), rng.random(K)
r_, ph = np.sqrt(u1), 2 * np.pi * u2
loc = np.stack([r_ * np.cos(ph), r_ * np.sin(ph), np.sqrt(1 - u1)], 1)
t1 = np.cross(nr, np.where(np.abs(nr[:, :1]) > 0.9, [[0, 1, 0]], [[1, 0, 0]]))
t1 /= np.linalg.norm(t1, axis=1, keepdims=True)
t2 = np.cross(nr, t1)
dirs = (loc[None, :, 0, None] * t1[:, None] + loc[None, :, 1, None] * t2[:, None] + loc[None, :, 2, None] * nr[:, None]).reshape(-1, 3)
org = np.repeat(vr + nr * 0.0012, K, 0)
_, ray_i, locs = rt.intersects_location(org, dirs, multiple_hits=False)[1], *(lambda r: (r[1], r[0]))(rt.intersects_location(org, dirs, multiple_hits=False))
dist = np.full(len(org), 1e9)
dist[ray_i] = np.linalg.norm(locs - org[ray_i], axis=1)
occ = np.exp(-dist / 0.09).reshape(N, K).mean(1)
ao = np.clip(1 - occ * 1.05, 0.05, 1)
ao[vkind == KIND_CAP] = 1
print('   ao range', ao.min().round(2), ao.max().round(2), 'mean', ao.mean().round(2))

# --------------------------------------------------------------------------------------------
# Levels of detail
# --------------------------------------------------------------------------------------------
print('levels of detail...')
skin_idx = np.arange(n_skin_faces)
fseg = vseg[faces[:, 0]]
fkind = vkind[faces].max(1)
importance = np.ones(N)


def simplify_seg(f, ratio, err, lock=True):
    """meshoptimizer keeps original vertices, so LODs share every vertex attribute."""
    idx = f.reshape(-1).astype(np.uint32)
    dst = np.zeros_like(idx)
    attrs = np.concatenate([body_out[0][1] * 1.0], 1).astype(np.float32)
    res = np.zeros(1, np.float32)
    opts = mo.SIMPLIFY_LOCK_BORDER if lock else 0
    n = mo.simplify_with_attributes(dst, idx, vr.astype(np.float32), attrs, np.array([0.35, 0.35, 0.35], np.float32),
                                    target_index_count=int(len(idx) * ratio) // 3 * 3, target_error=err, options=opts)
    return dst[:n].reshape(-1, 3).astype(int)


def lod(ratio, err, headboost, handboost, keep_caps=True, extras=True, cap_simple=False):
    out = []
    for s in range(len(SEG)):
        f = faces[(fseg == s) & (fkind == KIND_SKIN) & (np.arange(len(faces)) < n_skin_faces)]
        r = ratio * (headboost if s == SI['head'] else 1) * (handboost if SEG[s].startswith('farm') else 1)
        out.append(simplify_seg(f, min(1, r), err))
    if extras:
        for kd, r in ((KIND_EYE, .22), (KIND_TEETH, .14), (KIND_TONGUE, .3)):
            out.append(simplify_seg(faces[fkind == kd], r, .08, False))
    if keep_caps:
        out.append(faces[fkind == KIND_CAP])
    return np.concatenate(out)


def lod_whole(target_tris):
    """Distant bodies: no severable segments, one welded skin."""
    # weld duplicates over cuts so the simplifier can work across them
    q = np.round(vr * 1e5).astype(np.int64)
    _, first, inv = np.unique(q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791, return_index=True, return_inverse=True)
    f = first[inv][faces[:n_skin_faces]]
    # drop the inside of the mouth
    f = f[(mouth_f[f].max(1) < 0.5)]
    cur = f
    for step in (0.5, 0.25, 0.1, 0.0):
        tgt = max(target_tris, int(len(f) * step))
        idx = cur.reshape(-1).astype(np.uint32)
        dst = np.zeros_like(idx)
        res = np.zeros(1, np.float32)
        n = mo.simplify_with_attributes(dst, idx, vr.astype(np.float32), body_out[0][1].astype(np.float32), np.array([0.12, 0.12, 0.12], np.float32),
                                        target_index_count=tgt * 3, target_error=1.0, options=0)
        cur = dst[:n].reshape(-1, 3).astype(int)
    if len(cur) > target_tris * 1.4:
        idx = cur.reshape(-1).astype(np.uint32)
        dst = np.zeros_like(idx)
        n = mo.simplify_sloppy(dst, idx, vr.astype(np.float32), target_index_count=target_tris * 3, target_error=1.0)
        cur = dst[:n].reshape(-1, 3).astype(int)
    return cur


LODS = [faces, lod(0.17, 0.03, 1.0, 0.7), lod_whole(1500), lod_whole(420)]
for i, l in enumerate(LODS):
    print(f'  LOD{i}: {len(l)} tris, {len(np.unique(l))} verts')

# Reorder vertices so coarser levels touch a compact prefix of the buffers
order, seen = [], np.zeros(N, bool)
for l in reversed(LODS):
    for i in l.reshape(-1):
        if not seen[i]:
            seen[i] = True
            order.append(i)
order = np.array(order + [i for i in range(N) if not seen[i]])
inv = np.empty(N, int)
inv[order] = np.arange(N)
LODS = [inv[l] for l in LODS]
prefix = [int(l.max()) + 1 for l in LODS]
# cache optimise each level
opt = []
for l in LODS:
    idx = l.reshape(-1).astype(np.uint32)
    dst = np.zeros_like(idx)
    mo.optimize_vertex_cache(dst, idx, index_count=len(idx), vertex_count=N)
    opt.append(dst.astype(np.uint16))
print('  vertex prefixes', prefix)

# --------------------------------------------------------------------------------------------
# Writing
# --------------------------------------------------------------------------------------------


def oct_encode(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    e = n[:, :2].copy()
    neg = n[:, 2] < 0
    s = np.where(e >= 0, 1.0, -1.0)
    e[neg] = ((1 - np.abs(e[neg][:, ::-1])) * s[neg])
    return np.clip(np.round(e * 32767), -32767, 32767).astype(np.int16)


blobs, meta = [], {}
offset = 0


def put(name, arr):
    global offset
    b = arr.tobytes()
    pad = (-len(b)) % 4
    meta[name] = dict(type=str(arr.dtype), shape=list(arr.shape), offset=offset, bytes=len(b))
    blobs.append(b + b'\0' * pad)
    offset += len(b) + pad


put('skinIndex', top[order].astype(np.uint8))
put('skinWeight', tq[order].astype(np.uint8))
# seg, capOther, kind, zone
put('ident', np.stack([vseg, vcap, vkind, zone], 1)[order].astype(np.uint8))
put('paintA', (np.clip(np.stack([ao, scalp, beard, brow], 1), 0, 1)[order] * 255).round().astype(np.uint8))
put('paintB', (np.clip(np.stack([lips_f, lids_f, nails_f, mouth_f], 1), 0, 1)[order] * 255).round().astype(np.uint8))
# uv: heads get (angle, height), caps get (radius, angle), eyes get their local direction later from geometry
fuv = np.zeros((N, 2))
fuv[:, 0] = theta / np.pi
fuv[:, 1] = (1.27 + y / 100) / 2.6
for k in np.nonzero(vkind == KIND_CAP)[0]:
    fuv[k] = verts[k]['capuv']
put('uv', np.round(np.clip(fuv, -4, 4)[order] * 8191).astype(np.int16))
for i, o in enumerate(opt):
    put(f'index{i}', o)

POSQ = 32767 / 1.35  # +-1.35 m around (0, 1.05, 0)
ORIGIN = np.array([0, 1.05, 0])


def q16(p):
    r = np.round(p * POSQ)
    assert np.abs(r).max() <= 32767, np.abs(p).max()
    return r.astype(np.int16)


for name, (p, n, dg, ng) in zip(BODIES, body_out):
    put(f'body.{name}.pos', q16(p[order] - ORIGIN))
    put(f'body.{name}.nrm', oct_encode(n[order]))
hands = np.nonzero(np.abs(body_out[0][2][order]).max(1) > 1e-5)[0]
hr = (int(hands.min()), int(hands.max()) + 1)
put('grip.ids', hands.astype(np.uint16))
for name, (p, n, dg, ng) in zip(BODIES, body_out):
    put(f'grip.{name}.pos', q16(dg[order][hands]))
    put(f'grip.{name}.nrm', oct_encode(ng[order][hands]))
hids = np.nonzero((isHead)[order])[0]
put('head.ids', hids.astype(np.uint16))
for (name, *_), (d, n) in zip(FACES, face_out):
    put(f'face.{name}.pos', q16(d[order][hids] * 8))
    put(f'face.{name}.nrm', oct_encode(n[order][hids]))
for name, d in zip(EXPR, expr_out):
    put(f'expr.{name}.pos', q16(d[order][hids] * 8))

eyes = {b: np.round(D[f'b_{b}_eye'], 5).tolist() for b in BODIES}

header = dict(
    version=1, verts=N, posScale=1 / POSQ, deltaScale=1 / POSQ / 8, origin=ORIGIN.tolist(),
    bones=[dict(name=b[0], parent=(BI[b[1]] if b[1] else -1)) for b in BONES],
    bodies=[dict(name=n, joints=np.round(j, 5).tolist(), grips=np.round(g, 5).tolist(), eyes=eyes[n]) for n, j, g in zip(BODIES, joints_out, grips_out)],
    faces=[f[0] for f in FACES], expressions=list(EXPR), segments=SEG, zones=ZONES,
    cuts=[dict(name=n, prox=SI[c[3]], dist=SI[c[4]], point=c[0].round(5).tolist(), normal=c[1].round(5).tolist()) for n, c in CUTS.items()],
    prefix=prefix, buffers=meta,
    credit='Human anatomy sculpted for KLEOS by tools/human',
)
hj = json.dumps(header, separators=(',', ':')).encode()
hj += b' ' * ((-len(hj)) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'wb') as f:
    f.write(b'KLB1')
    f.write(struct.pack('<I', len(hj)))
    f.write(hj)
    for b in blobs:
        f.write(b)
print(f'wrote {OUT}: {os.path.getsize(OUT)/1e6:.2f} MB')
