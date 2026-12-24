#!/usr/bin/env python3
"""
Builds public/assets/body.bin: the human anatomy used by every character in KLEOS.

Source data: the MakeHuman / MPFB2 base mesh, rig, weights and shape targets (CC0 1.0),
as redistributed inside the `anny` wheel on PyPI.

    pip download anny --no-deps -d tools/.cache && unzip tools/.cache/anny-*.whl -d tools/.cache/anny
    pip install numpy pillow trimesh embreex meshoptimizer
    python3 tools/build_body.py tools/.cache/anny/anny/data/mpfb2

What comes out:
  * one shared topology, pre-sliced along ten anatomical cut planes so any limb can be severed on any body
  * hidden "cap" triangles that close both sides of every cut
  * body shapes, faces, expressions and hand grips as vertex data over that one topology
  * four levels of detail that only differ in their index buffers
  * a 26 bone skeleton with twist bones, in which every bone has identity rotation in the bind pose
"""
import collections
import ctypes
import gzip
import json
import os
import struct
import sys

import meshoptimizer as mo
import numpy as np
import trimesh
from PIL import Image

# The PyPI binding leaves argtypes unset for the attribute-aware simplifier, so size_t arguments get truncated. Declare them.
_pu, _pf, _sz = ctypes.POINTER(ctypes.c_uint), ctypes.POINTER(ctypes.c_float), ctypes.c_size_t
_fn = sys.modules['meshoptimizer.simplifier'].lib.meshopt_simplifyWithAttributes
_fn.argtypes = [_pu, _pu, _sz, _pf, _sz, _sz, _pf, _sz, _pf, _sz, ctypes.POINTER(ctypes.c_ubyte), _sz, ctypes.c_float, ctypes.c_uint, _pf]
_fn.restype = _sz

SRC = sys.argv[1] if len(sys.argv) > 1 else 'tools/.cache/anny/anny/data/mpfb2'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'public/assets/body.bin'
rng = np.random.default_rng(7)

# --------------------------------------------------------------------------------------------
# Loading the base mesh
# --------------------------------------------------------------------------------------------


def load_obj(path):
    v, vt, groups, g = [], [], collections.OrderedDict(), None
    for line in open(path):
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g':
            g = p[1]
        elif p[0] == 'f':
            groups.setdefault(g, []).append([tuple(int(a) - 1 if a else -1 for a in q.split('/'))[:2] for q in p[1:]])
    return np.array(v), np.array(vt), groups


BASE, VT, GROUPS = load_obj(f'{SRC}/3dobjs/base.obj')
RIG = json.load(open(f'{SRC}/rigs/standard/rig.game_engine.json'))
RIG = RIG.get('bones', RIG)
WEIGHTS = json.load(open(f'{SRC}/rigs/standard/weights.game_engine.json'))['weights']

_cache = {}


def target(path):
    """Returns a dense (N,3) offset for a shape target."""
    if path not in _cache:
        d = np.zeros_like(BASE)
        with gzip.open(f'{SRC}/targets/{path}.target.gz', 'rt') as f:
            for line in f:
                p = line.split()
                if len(p) == 4 and p[0][0] != '#':
                    d[int(p[0])] = [float(p[1]), float(p[2]), float(p[3])]
        _cache[path] = d
    return _cache[path]


def split3(x, lo, mid, hi):
    """MakeHuman style piecewise-linear weights around 0.5."""
    if x < 0.5:
        return {lo: 1 - 2 * x, mid: 2 * x}
    return {mid: 2 - 2 * x, hi: 2 * x - 1}


def shape(gender='male', age='young', age_w=1.0, muscle=0.5, weight=0.5, height=0.5, ideal=0.5, race=(0.0, 0.0, 1.0), extra=None):
    v = BASE.copy()
    ages = {age: age_w}
    if age_w < 1:
        ages['young' if age == 'old' else 'old'] = 1 - age_w
    mus = split3(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
    wei = split3(weight, 'minweight', 'averageweight', 'maxweight')
    for a, aw in ages.items():
        if aw <= 0:
            continue
        for r, rw in zip(('african', 'asian', 'caucasian'), race):
            if rw > 0:
                v += target(f'macrodetails/{r}-{gender}-{a}') * rw * aw
        for m, mw in mus.items():
            for w, ww in wei.items():
                k = mw * ww * aw
                if k <= 0:
                    continue
                v += target(f'macrodetails/universal-{gender}-{a}-{m}-{w}') * k
                if height != 0.5:
                    hk = 'maxheight' if height > 0.5 else 'minheight'
                    v += target(f'macrodetails/height/{gender}-{a}-{m}-{w}-{hk}') * k * abs(height - 0.5) * 2
                if ideal != 0.5:
                    pk = 'idealproportions' if ideal > 0.5 else 'uncommonproportions'
                    v += target(f'macrodetails/proportions/{gender}-{a}-{m}-{w}-{pk}') * k * abs(ideal - 0.5) * 2
                if gender == 'female':
                    try:
                        v += target(f'breast/female-{a}-{m}-{w}-averagecup-averagefirmness') * k
                    except FileNotFoundError:
                        pass
    for name, k in (extra or {}).items():
        v += target(name) * k
    return v


# --------------------------------------------------------------------------------------------
# Skeleton
# --------------------------------------------------------------------------------------------
BONES = [
    # name, parent, source rig bone
    ('pelvis', None, 'pelvis'), ('spine1', 'pelvis', 'spine_01'), ('spine2', 'spine1', 'spine_02'), ('spine3', 'spine2', 'spine_03'),
    ('neck', 'spine3', 'neck_01'), ('head', 'neck', 'head'),
    ('clavL', 'spine3', 'clavicle_l'), ('uarmL', 'clavL', 'upperarm_l'), ('uarmRollL', 'uarmL', 'upperarm_l'),
    ('farmL', 'uarmL', 'lowerarm_l'), ('farmRollL', 'farmL', 'lowerarm_l'), ('handL', 'farmL', 'hand_l'),
    ('clavR', 'spine3', 'clavicle_r'), ('uarmR', 'clavR', 'upperarm_r'), ('uarmRollR', 'uarmR', 'upperarm_r'),
    ('farmR', 'uarmR', 'lowerarm_r'), ('farmRollR', 'farmR', 'lowerarm_r'), ('handR', 'farmR', 'hand_r'),
    ('thighL', 'pelvis', 'thigh_l'), ('calfL', 'thighL', 'calf_l'), ('footL', 'calfL', 'foot_l'), ('toeL', 'footL', 'ball_l'),
    ('thighR', 'pelvis', 'thigh_r'), ('calfR', 'thighR', 'calf_r'), ('footR', 'calfR', 'foot_r'), ('toeR', 'footR', 'ball_r'),
]
BI = {b[0]: i for i, b in enumerate(BONES)}


def cube(v, name):
    ids = sorted({a[0] for f in GROUPS[name] for a in f})
    return v[ids].mean(0)


def rig_joints(v):
    """Head and tail position of every bone in the 53 bone source rig for a given body shape."""
    out = {}
    for name, b in RIG.items():
        ends = []
        for e in ('head', 'tail'):
            s = b[e]
            if s['strategy'] == 'CUBE':
                ends.append(cube(v, s['cube_name']))
            elif s['strategy'] == 'VERTEX':
                ends.append(v[s['vertex_index']])
            elif s['strategy'] == 'MEAN':
                ends.append(v[s['vertex_indices']].mean(0))
            else:
                raise ValueError(s['strategy'])
        out[name] = (np.array(ends[0]), np.array(ends[1]))
    return out


# --------------------------------------------------------------------------------------------
# Fingers: baked, because hands here are nearly always relaxed or closed round something
# --------------------------------------------------------------------------------------------


def rot(axis, ang):
    a = axis / np.linalg.norm(axis)
    c, s = np.cos(ang), np.sin(ang)
    x, y, z = a
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


FINGERS = ('index', 'middle', 'ring', 'pinky')
RAW_W = {k: np.array([[int(a), b] for a, b in w]) for k, w in WEIGHTS.items() if len(w)}


def pose_fingers(v, joints, curls, thumb):
    """Linear blend skins only the finger bones. curls: per finger (mcp, pip, dip) in degrees."""
    out = v.copy()
    tips = {}
    for side, sgn in (('l', 1), ('r', -1)):
        J = lambda n: joints[f'{n}_{side}']
        wrist = J('hand')[0]
        palm = np.cross(J('index_01')[0] - wrist, J('pinky_01')[0] - wrist) * sgn
        palm /= np.linalg.norm(palm)  # points out of the palm
        delta = np.zeros_like(v)
        chains = [(f, [c for c in curls[f]]) for f in FINGERS]
        for f, ang in chains:
            R, T = np.eye(3), np.zeros(3)
            for k in range(3):
                name = f'{f}_0{k + 1}'
                h, t = J(name)
                d = (t - h) / np.linalg.norm(t - h)
                axis = np.cross(d, palm)
                axis /= np.linalg.norm(axis)
                splay = 0.0
                if k == 0:
                    splay = {'index': 4, 'middle': 0, 'ring': -4, 'pinky': -9}[f] * sgn * min(1, ang[0] / 60)
                L = rot(axis, np.radians(ang[k])) @ rot(palm, np.radians(splay))
                # world transform: p -> R (h + L (p - h)) + T
                T = R @ (h - L @ h) + T
                R = R @ L
                w = RAW_W[f'{name}_{side}']
                ids = w[:, 0].astype(int)
                p = v[ids]
                delta[ids] += ((p @ R.T + T) - p) * w[:, 1:2]
                if k == 2:
                    tips[f'{f}_{side}'] = R @ t + T
                tips[f'{f}{k}_{side}'] = R @ h + T
        R, T = np.eye(3), np.zeros(3)
        for k in range(3):
            name = f'thumb_0{k + 1}'
            h, t = J(name)
            d = (t - h) / np.linalg.norm(t - h)
            across = J('pinky_01')[0] - J('index_01')[0]
            across /= np.linalg.norm(across)
            bend = np.cross(d, across * 0.75 + palm * 0.65)
            bend /= np.linalg.norm(bend)
            L = rot(bend, np.radians(thumb[k]))
            if k == 0:
                L = rot(np.cross(d, palm), np.radians(thumb[3])) @ L
            T = R @ (h - L @ h) + T
            R = R @ L
            w = RAW_W[f'{name}_{side}']
            ids = w[:, 0].astype(int)
            p = v[ids]
            delta[ids] += ((p @ R.T + T) - p) * w[:, 1:2]
            tips[f'thumb{k}_{side}'] = R @ h + T
            if k == 2:
                tips[f'thumb_{side}'] = R @ t + T
        out += delta
    return out, tips


RELAXED = dict(index=(16, 22, 12), middle=(20, 26, 14), ring=(24, 30, 16), pinky=(27, 34, 18))
GRIP = dict(index=(62, 84, 42), middle=(68, 86, 44), ring=(72, 86, 46), pinky=(74, 84, 46))

# --------------------------------------------------------------------------------------------
# Body, face and expression recipes
# --------------------------------------------------------------------------------------------
BODIES = collections.OrderedDict(
    soldier=dict(gender='male', muscle=0.86, weight=0.46, height=0.52, ideal=0.95, race=(0.08, 0.0, 0.92),
                 extra={'torso/torso-vshape-incr': 0.35}),
    hero=dict(gender='male', muscle=1.0, weight=0.44, height=0.57, ideal=1.0, race=(0.05, 0.0, 0.95),
              extra={'torso/torso-vshape-incr': 0.75, 'torso/torso-muscle-pectoral-incr': 0.35, 'torso/torso-muscle-dorsi-incr': 0.3}),
    giant=dict(gender='male', muscle=1.0, weight=0.72, height=0.73, ideal=0.7, race=(0.05, 0.0, 0.95),
               extra={'torso/torso-vshape-incr': 0.45, 'neck/neck-scale-horiz-incr': 0.35}),
    elder=dict(gender='male', age='old', age_w=0.85, muscle=0.42, weight=0.5, height=0.50, ideal=0.6, race=(0.05, 0.0, 0.95)),
    woman=dict(gender='female', muscle=0.66, weight=0.44, height=0.55, ideal=0.9, race=(0.05, 0.05, 0.9)),
    amazon=dict(gender='female', muscle=0.95, weight=0.45, height=0.60, ideal=0.95, race=(0.08, 0.04, 0.88)),
)

F = lambda **k: k
FACES = [
    # name, race mix, age, weights of feature targets
    ('kouros', (0.0, 0.0, 1.0), 0.0, {'nose/nose-greek-incr': 0.7, 'chin/chin-prominent-incr': 0.3, 'head/head-oval': 0.5, 'chin/chin-width-incr': 0.2}),
    ('hawk', (0.1, 0.0, 0.9), 0.15, {'nose/nose-hump-incr': 0.7, 'nose/nose-scale-depth-incr': 0.45, 'cheek/l-cheek-bones-incr': 0.6, 'cheek/r-cheek-bones-incr': 0.6, 'head/head-fat-decr': 0.5, 'chin/chin-bones-incr': 0.4}),
    ('bull', (0.05, 0.0, 0.95), 0.1, {'head/head-square': 0.7, 'chin/chin-width-incr': 0.7, 'nose/nose-scale-horiz-incr': 0.5, 'nose/nose-compression-compress': 0.4, 'chin/chin-bones-incr': 0.5, 'forehead/forehead-nubian-incr': 0.3}),
    ('gaunt', (0.0, 0.1, 0.9), 0.35, {'head/head-rectangular': 0.6, 'head/head-fat-decr': 0.8, 'cheek/l-cheek-inner-decr': 0.5, 'cheek/r-cheek-inner-decr': 0.5, 'chin/chin-height-incr': 0.4, 'nose/nose-scale-vert-incr': 0.3}),
    ('fox', (0.0, 0.05, 0.95), 0.0, {'head/head-invertedtriangular': 0.6, 'nose/nose-point-up': 0.3, 'chin/chin-triangle': 0.5, 'cheek/l-cheek-bones-incr': 0.4, 'cheek/r-cheek-bones-incr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.2}),
    ('boar', (0.15, 0.0, 0.85), 0.25, {'head/head-round': 0.5, 'head/head-fat-incr': 0.35, 'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-curve-concave': 0.3, 'chin/chin-jaw-drop-incr': 0.3, 'chin/chin-width-incr': 0.5}),
    ('lion', (0.0, 0.0, 1.0), 0.05, {'nose/nose-greek-incr': 0.9, 'nose/nose-scale-horiz-incr': 0.25, 'chin/chin-prominent-incr': 0.5, 'chin/chin-cleft-incr': 0.6, 'cheek/l-cheek-bones-incr': 0.5, 'cheek/r-cheek-bones-incr': 0.5, 'chin/chin-bones-incr': 0.3}),
    ('nubian', (0.95, 0.0, 0.05), 0.0, {'cheek/l-cheek-bones-incr': 0.4, 'cheek/r-cheek-bones-incr': 0.4, 'chin/chin-prominent-incr': 0.3, 'head/head-oval': 0.4}),
    ('mariner', (0.0, 0.0, 1.0), 0.5, {'nose/nose-hump-incr': 0.4, 'nose/nose-point-down': 0.4, 'head/head-diamond': 0.4, 'mouth/mouth-angles-down': 0.4, 'chin/chin-prognathism-incr': 0.2}),
    ('shepherd', (0.05, 0.15, 0.8), 0.0, {'head/head-round': 0.4, 'nose/nose-scale-vert-decr': 0.4, 'nose/nose-point-up': 0.3, 'chin/chin-height-decr': 0.2}),
    ('elder', (0.0, 0.0, 1.0), 1.0, {'nose/nose-hump-incr': 0.3, 'nose/nose-greek-incr': 0.4, 'head/head-fat-decr': 0.4, 'mouth/mouth-angles-down': 0.3}),
    ('kore', (0.0, 0.0, 1.0), 0.0, {'nose/nose-greek-incr': 0.4, 'head/head-oval': 0.5}),
    ('amazon', (0.1, 0.1, 0.8), 0.0, {'cheek/l-cheek-bones-incr': 0.6, 'cheek/r-cheek-bones-incr': 0.6, 'chin/chin-prominent-incr': 0.3, 'nose/nose-hump-incr': 0.25}),
    ('weaver', (0.05, 0.05, 0.9), 0.3, {'head/head-round': 0.4, 'nose/nose-scale-vert-decr': 0.2}),
]
FACE_FEMALE = {'kore', 'amazon', 'weaver'}

# --------------------------------------------------------------------------------------------
# Topology: triangulate, slice along cut planes, build caps, build LODs. Done once on a reference body.
# --------------------------------------------------------------------------------------------
print('shapes...')
REF_NAME = 'soldier'
ref = shape(**BODIES[REF_NAME])
ref_j = rig_joints(ref)

body_ids = np.arange(13380)
tris, tri_group = [], []
for f in GROUPS['body']:
    a = [c[0] for c in f]
    # split quads along the shorter diagonal of the reference shape
    if np.linalg.norm(ref[a[0]] - ref[a[2]]) <= np.linalg.norm(ref[a[1]] - ref[a[3]]):
        tris += [(a[0], a[1], a[2]), (a[0], a[2], a[3])]
    else:
        tris += [(a[1], a[2], a[3]), (a[1], a[3], a[0])]
tris = np.array(tris)

# Per vertex uv (first occurrence is fine: only used to sample the soft masks)
uv = np.zeros((len(BASE), 2))
for fs in GROUPS.values():
    for f in fs:
        for vi, ti in f:
            if ti >= 0:
                uv[vi] = VT[ti]


def sample_mask(name):
    im = np.asarray(Image.open(f'{SRC}/textures/mpfb_{name}.jpg').convert('L'), dtype=np.float32) / 255
    h, w = im.shape
    x = np.clip((uv[:, 0] * w).astype(int), 0, w - 1)
    y = np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1)
    return im[y, x]


mask_lips = sample_mask('lips')
mask_lids = sample_mask('eyelids')
mask_nails = np.maximum(sample_mask('fingernails'), sample_mask('toenails'))
mask_mouth = sample_mask('inside-mouth')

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

J = {k: v[0] for k, v in ref_j.items()}
JT = {k: v[1] for k, v in ref_j.items()}


def between(a, b, t):
    return a * (1 - t) + b * t


_n = lambda a: a / np.linalg.norm(a)
# name: (point, normal from proximal to distal, radius limit, proximal segment, distal segment)
CUTS = collections.OrderedDict()
CUTS['neck'] = (between(J['neck_01'], J['head'], 0.27), _n(J['head'] - J['neck_01'] + np.array([0, .25, 0.0])), 1.05, 'chest', 'head')
CUTS['waist'] = (between(J['spine_01'], J['spine_02'], 0.55), np.array([0, 1.0, 0]), 2.4, 'hips', 'chest')
for s, S in (('l', 'L'), ('r', 'R')):
    CUTS[f'shoulder{S}'] = (between(J[f'upperarm_{s}'], J[f'lowerarm_{s}'], 0.36), _n(J[f'lowerarm_{s}'] - J[f'upperarm_{s}']), 1.0, 'chest', f'uarm{S}')
    CUTS[f'elbow{S}'] = (between(J[f'lowerarm_{s}'], J[f'hand_{s}'], 0.22), _n(J[f'hand_{s}'] - J[f'lowerarm_{s}']), 0.85, f'uarm{S}', f'farm{S}')
    CUTS[f'hip{S}'] = (between(J[f'thigh_{s}'], J[f'calf_{s}'], 0.46), _n(J[f'calf_{s}'] - J[f'thigh_{s}']), 1.35, 'hips', f'thigh{S}')
    CUTS[f'knee{S}'] = (between(J[f'calf_{s}'], J[f'foot_{s}'], 0.20), _n(J[f'foot_{s}'] - J[f'calf_{s}']), 1.1, f'thigh{S}', f'shin{S}')

print('cutting...')
P = evalv(ref)
barrier = set()
cut_loops = {}
for name, (pt, nrm, rad, prox, dist) in CUTS.items():
    d = (P - pt) @ nrm
    # snap vertices that are almost on the plane, to avoid slivers
    d[np.abs(d) < 0.012] = 0.012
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
SEED = dict(chest=(J['spine_03'] + JT['spine_03']) / 2, hips=J['pelvis'], head=JT['head'])
for s, S in (('l', 'L'), ('r', 'R')):
    SEED[f'uarm{S}'] = between(J[f'upperarm_{s}'], J[f'lowerarm_{s}'], 0.8)
    SEED[f'farm{S}'] = J[f'hand_{s}']
    SEED[f'thigh{S}'] = between(J[f'thigh_{s}'], J[f'calf_{s}'], 0.85)
    SEED[f'shin{S}'] = J[f'foot_{s}']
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

for name, kind in (('helper-upper-teeth', KIND_TEETH), ('helper-lower-teeth', KIND_TEETH), ('helper-tongue', KIND_TONGUE), ('helper-l-eye', KIND_EYE), ('helper-r-eye', KIND_EYE)):
    for f in GROUPS[name]:
        q = [add_vert(c[0], SI['head'], 255, kind) for c in f]
        faces += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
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


# Smooth normals on the uncut base mesh (body + extras), so cuts never show as seams
base_faces = []
for g in ('body', 'helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue', 'helper-l-eye', 'helper-r-eye'):
    for f in GROUPS[g]:
        a = [c[0] for c in f]
        base_faces += [(a[0], a[1], a[2]), (a[0], a[2], a[3])]
base_faces = np.array(base_faces)


def normals_base(v):
    n = np.zeros_like(v)
    fn = np.cross(v[base_faces[:, 1]] - v[base_faces[:, 0]], v[base_faces[:, 2]] - v[base_faces[:, 0]])
    for k in range(3):
        np.add.at(n, base_faces[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def final_normals(v, joints):
    n = E(normals_base(v))
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    # caps use the plane normal of the cut
    for k in np.nonzero(vkind == KIND_CAP)[0]:
        ci, sg = verts[k]['capn']
        nrm = list(CUTS.values())[ci][1]
        n[k] = nrm * sg
    return n


# --------------------------------------------------------------------------------------------
# Skin weights
# --------------------------------------------------------------------------------------------
W = np.zeros((len(BASE), len(BONES)))
SRC2 = {}
for i, (n, p, s) in enumerate(BONES):
    SRC2.setdefault(s, []).append(i)
for name, w in RAW_W.items():
    ids, val = w[:, 0].astype(int), w[:, 1]
    tgt = name
    if any(name.startswith(f) for f in FINGERS + ('thumb',)):
        tgt = 'hand_' + name[-1]
    if name == 'Root':
        tgt = 'pelvis'
    if tgt not in SRC2:
        raise KeyError(tgt)
    b = SRC2[tgt]
    if len(b) == 1:
        W[ids, b[0]] += val
    else:  # split between the swing bone and its twist bone, along the limb
        h, t = ref_j[tgt]
        ax = t - h
        s = np.clip(((ref[ids] - h) @ ax) / (ax @ ax), 0, 1)
        s = np.clip((s - 0.08) / 0.84, 0, 1)
        s = s * s * (3 - 2 * s)
        W[ids, b[0]] += val * (1 - s)
        W[ids, b[1]] += val * s
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# eyes, teeth, tongue follow the head rigidly
for g in ('helper-l-eye', 'helper-r-eye', 'helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue'):
    ids = sorted({c[0] for f in GROUPS[g] for c in f})
    W[ids] = 0
    W[ids, BI['head']] = 1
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
Pn = E(BASE)  # neutral reference positions, in decimetres
zone = np.zeros(N, int)
B2Z = {'pelvis': 'hips', 'spine1': 'torso', 'spine2': 'torso', 'spine3': 'torso', 'clavL': 'torso', 'clavR': 'torso', 'neck': 'neck', 'head': 'face'}
for S in 'LR':
    B2Z |= {f'uarm{S}': f'uarm{S}', f'uarmRoll{S}': f'uarm{S}', f'farm{S}': f'farm{S}', f'farmRoll{S}': f'farm{S}', f'hand{S}': f'hand{S}',
            f'thigh{S}': f'thigh{S}', f'calf{S}': f'shin{S}', f'foot{S}': f'foot{S}', f'toe{S}': f'foot{S}'}
for i, b in enumerate(BONES):
    zone[dom == i] = ZI[B2Z[b[0]]]

# Head coordinates from the neutral mesh: angle round the vertical axis, height
hc = np.array([0.0, 7.25, 0.35])
rel = Pn - hc
theta = np.arctan2(rel[:, 0], rel[:, 2])  # 0 = straight ahead, + = character's left
isHead = vseg == SI['head']


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


y, z, x = Pn[:, 1], Pn[:, 2], np.abs(Pn[:, 0])
# hairline: high on the brow, sweeping down in front of the ear, round to the nape
at = np.abs(theta)
hairline = np.interp(at, [0, .5, .85, 1.15, 1.35, 1.6, 2.0, 2.6, 3.14], [7.96, 8.05, 7.86, 7.42, 7.17, 7.05, 6.85, 6.55, 6.45])
scalp = np.clip((y - hairline + 0.17) / 0.40, 0, 1) * isHead  # a slope, so that the shader can put a soft, uneven edge on it
beardtop = np.interp(at, [0, .25, .45, .7, .95, 1.2, 1.35, 1.6], [6.72, 6.76, 6.72, 6.78, 6.95, 7.2, 7.3, 6.0])
beard = smooth(0.08, -0.06, y - beardtop) * smooth(1.5, 1.3, at) * smooth(5.95, 6.15, y - 0.0) * isHead
mous = np.exp(-((y - 6.80) / 0.055) ** 2) * smooth(0.34, 0.24, x) * (z > 1.2) * isHead
beard = np.maximum(beard, mous)
lips_f = E(mask_lips)
beard *= (1 - np.clip(lips_f * 1.5, 0, 1))
# height above or below the line of the eyebrow, which follows the ridge of bone over the eye; the shader draws the hairs
browline = np.interp(x, [0, .10, .20, .33, .42, .52, .62], [7.415, 7.43, 7.465, 7.50, 7.49, 7.43, 7.35])
brow = np.clip(0.5 + (y - browline) / 0.36, 0, 1) * (z > 0.8) * isHead
zone[(scalp > 0.5) & isHead] = ZI['scalp']
lids_f, nails_f, mouth_f = E(mask_lids), E(mask_nails), E(mask_mouth)

# --------------------------------------------------------------------------------------------
# Evaluate all shapes
# --------------------------------------------------------------------------------------------
SCALE = 0.1  # decimetres to metres


def ground(v):
    return v[body_ids][:, 1].min()


print('bodies...')
body_out, joints_out, grips_out = [], [], []
finger_cache = {}
for name, spec in BODIES.items():
    v = shape(**spec)
    if name not in ('woman', 'amazon', 'elder'):
        # the heads of MakeHuman's most muscular bodies come out small; heroic, not caricature
        pass
    jn = rig_joints(v)
    g0 = ground(v)
    relaxed, _ = pose_fingers(v, jn, RELAXED, (6, 10, 8, 0))
    grip, tips = pose_fingers(v, jn, GRIP, (18, 38, 44, 22))
    vr = (relaxed - [0, g0, 0]) * SCALE
    vg = (grip - [0, g0, 0]) * SCALE
    joints = []
    for bn, par, sb in BONES:
        joints.append((jn[sb][0] - [0, g0, 0]) * SCALE)
    joints = np.array(joints)
    # twist bones sit at the middle of their limb only for reference; they share the joint of their parent
    nr = final_normals(vr, jn)
    ng = final_normals(vg, jn)
    body_out.append((E(vr), nr, E(vg) - E(vr), ng))
    joints_out.append(joints)
    # Grip frame: a line through the middle of the curled fingers
    fr = []
    for s in ('l', 'r'):
        cs = []
        for f in FINGERS:
            cs.append((tips[f'{f}0_{s}'] * 0.8 + tips[f'{f}1_{s}'] * 0.9 + tips[f'{f}2_{s}'] * 1.1 + tips[f'{f}_{s}'] * 1.2) / 4)
        cs = (np.array(cs) - [0, g0, 0]) * SCALE
        axis = _n(cs[0] - cs[3])  # towards the thumb side
        centre = cs.mean(0)
        wrist = (jn[f'hand_{s}'][0] - [0, g0, 0]) * SCALE
        knuck = ((jn[f'middle_01_{s}'][0] - [0, g0, 0]) * SCALE) - wrist
        fwd = _n(knuck - axis * (knuck @ axis))  # wrist to knuckles, perpendicular to the held axis
        fr.append(np.concatenate([centre, axis, fwd]))
    grips_out.append(np.array(fr))
    print(f'  {name:8s} height {(v[body_ids][:,1].max()-g0)*SCALE:.3f} m, shoulder width {abs(joints[BI["uarmL"]][0])*2:.3f}')

print('faces...')
# faces are deltas over a neutral head of the same gender, faded out towards the neck cut
nk = CUTS['neck']
fade = smooth(0.05, 0.75, (E(ref) - nk[0]) @ nk[1]) * isHead
head_ids = np.nonzero(isHead & (vkind != KIND_CAP))[0]
face_out = []
for name, race, age, feats in FACES:
    fem = name in FACE_FEMALE
    base_spec = dict(BODIES['woman' if fem else REF_NAME])
    base_spec.pop('extra', None)
    v0 = shape(**base_spec)
    sp = dict(base_spec, race=race, extra=feats)
    if age > 0:
        sp |= dict(age='old', age_w=age)
    v1 = shape(**sp)
    # align at the neck joint so ageing (which shrinks the body) does not move the head
    j0, j1 = rig_joints(v0), rig_joints(v1)
    v1 = v1 + (j0['head'][0] - j1['head'][0])
    d = (E(v1) - E(v0)) * fade[:, None]
    # normals of the full head with the delta applied, evaluated on the reference body
    full = v0 + (v1 - v0) * 1.0
    n1 = final_normals(full, None)
    n0 = final_normals(v0, None)
    nn = n0 * (1 - fade[:, None]) + n1 * fade[:, None]
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    face_out.append((d * SCALE, nn))


print('expressions...')
fu = lambda n: target_abs(f'{SRC}/../faceunits01/targets/{n}')


def target_abs(p):
    d = np.zeros_like(BASE)
    for ext in ('.target.gz', '.target'):
        if os.path.exists(p + ext):
            op = gzip.open if ext.endswith('gz') else open
            with op(p + ext, 'rt') as f:
                for line in f:
                    q = line.split()
                    if len(q) == 4 and q[0][0] != '#':
                        d[int(q[0])] = [float(q[1]), float(q[2]), float(q[3])]
            return d
    raise FileNotFoundError(p)


fu_dir = f'{SRC}/../faceunits01/targets/faceunits'
names = sorted(os.listdir(fu_dir)) if os.path.isdir(fu_dir) else []
print('   units:', [n.split('.')[0] for n in names])


def units(**k):
    d = np.zeros_like(BASE)
    for n, w in k.items():
        opts = [n] if os.path.exists(f'{fu_dir}/{n}.target.gz') or os.path.exists(f'{fu_dir}/{n}.target') else [n + 'Left', n + 'Right']
        for o in opts:
            d += target_abs(f'{fu_dir}/{o}') * w
    return d


EXPR = collections.OrderedDict(
    shout=units(jawOpen=0.95, browDown=0.9, noseSneer=0.8, mouthStretch=0.4, mouthUpperUp=0.55, mouthLowerDown=0.5, eyeSquint=0.4),
    pain=units(jawOpen=0.32, eyeBlink=0.55, browDown=0.8, noseSneer=1.0, mouthStretch=0.8, cheekSquint=0.8, mouthUpperUp=0.6, browInnerUp=0.5),
    dead=units(jawOpen=0.30, eyeBlink=0.62, mouthFrown=0.25),
)
expr_out = [E(d) * SCALE * fade[:, None] for d in EXPR.values()]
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
        out.append(faces[(fkind == KIND_EYE) | (fkind == KIND_TEETH) | (fkind == KIND_TONGUE)] if extras is True else faces[fkind == KIND_EYE])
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


LODS = [faces, lod(0.27, 0.02, 1.0, 0.8), lod_whole(1500), lod_whole(420)]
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
fuv[:, 1] = (Pn[:, 1] - 6.0) / 2.6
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

eyes = {}
for b, spec in BODIES.items():
    v = shape(**spec)
    g0 = ground(v)
    e = []
    for s in 'lr':
        ids = sorted({c[0] for f in GROUPS[f'helper-{s}-eye'] for c in f})
        p = (v[ids] - [0, g0, 0]) * SCALE
        c = (p.min(0) + p.max(0)) / 2
        e.append([*c.round(5).tolist(), round(float(np.linalg.norm(p - c, axis=1).mean()), 5)])
    eyes[b] = e

header = dict(
    version=1, verts=N, posScale=1 / POSQ, deltaScale=1 / POSQ / 8, origin=ORIGIN.tolist(),
    bones=[dict(name=b[0], parent=(BI[b[1]] if b[1] else -1)) for b in BONES],
    bodies=[dict(name=n, joints=np.round(j, 5).tolist(), grips=np.round(g, 5).tolist(), eyes=eyes[n]) for n, j, g in zip(BODIES, joints_out, grips_out)],
    faces=[f[0] for f in FACES], expressions=list(EXPR), segments=SEG, zones=ZONES,
    cuts=[dict(name=n, prox=SI[c[3]], dist=SI[c[4]], point=((c[0] - [0, ground(ref), 0]) * SCALE).round(5).tolist(), normal=c[1].round(5).tolist()) for n, c in CUTS.items()],
    prefix=prefix, buffers=meta,
    credit='Human anatomy derived from the MakeHuman / MPFB2 base mesh and targets, CC0 1.0',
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
