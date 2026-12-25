"""python show.py out.png what : pictures of what make.py built. what = faces:kouros,hawk,... | looks | hands | line"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402
import look  # noqa: E402

D = np.load(os.path.join(HERE, '..', '.cache', 'human.npz'))
out, what = sys.argv[1], sys.argv[2]
kind, _, rest = what.partition(':')
FEM = dict(zip(D['faces'].tolist(), D['faces_fem'].tolist()))
q = D['q']
ns = int(D['nskin'])


def put(v, at=(0, 0, 0), only=None):
    n = v + np.asarray(at)
    col = np.tile([[.60, .37, .27]], (ns, 1))
    lp = D['lips'][:ns, None]
    col = col * (1 - lp) + np.array([.47, .20, .17]) * lp
    mo = D['mouth'][:ns, None]
    col = col * (1 - mo) + np.array([.30, .07, .06]) * mo
    look.mesh('skin', n[:ns], D['F'], SK, col=col)
    for k, c, r in (('upper', (.72, .66, .55), .25), ('lower', (.72, .66, .55), .25), ('tongue', (.45, .15, .13), .4)):
        f = D['f_' + k]
        u, i = np.unique(f, return_inverse=True)
        look.mesh(k, n[u], i.reshape(-1, 3), look.clay(c, r))
    for s, k in ((1, 'eyeL'), (-1, 'eyeR')):
        f = D['f_' + k]
        u, i = np.unique(f, return_inverse=True)
        p = v[u]
        ctr = (p.max(0) + p.min(0)) / 2
        d = (p - ctr) / np.linalg.norm(p - ctr, axis=1, keepdims=True)
        z = d[:, 2:3]
        c = np.where(z > .986, (.01, .01, .01), np.where(z > .885, (.16, .09, .035), (.70, .66, .62)))
        look.mesh(k, n[u], i.reshape(-1, 3), EY, col=c)


s = look.reset()
SK, EY = look.clay(rough=.5, sss=1., vertex=True), look.clay(rough=.06, vertex=True)
ps = []


def snap(pos, at, lens, res, n=10):
    ps.append(f'{out}.{len(ps)}.png')
    look.shoot(ps[-1], pos, at, lens, res, n)


if kind in ('faces', 'looks'):
    names = rest.split(',') if rest else ['shout', 'pain', 'dead']
    for i, nm in enumerate(names):
        x = i * 1.6
        if kind == 'faces':
            b = 'woman' if FEM[nm] else 'soldier'
            v = D[f'b_{b}_v'] + D[f'f_{nm}_d']
        else:
            b = 'soldier'
            v = D[f'b_{b}_v'] + D[f'e_{nm}']
        e = D[f'b_{b}_eye'][:, :3].mean(0)
        put(v, (x, 0, 0))
        c = e + (x, -.03, -.07)
        look.light(c + (.45, .45, .65), c, 9, .35, (1, .93, .84))
        look.light(c + (-.6, .1, .35), c, 3, .5, (.75, .85, 1))
    for i, nm in enumerate(names):
        e = D['b_woman_eye' if FEM.get(nm) else 'b_soldier_eye'][:, :3].mean(0)
        c = e + (i * 1.6, -.03, -.07)
        snap(c + (.42, .02, .82), c, 105, (300, 380))
        if kind == 'looks':
            snap(c + (.0, -.02, .90), c, 105, (300, 380))
    look.sheet(ps, out, 7 if kind == 'faces' else 6)
elif kind == 'hands':
    put(D['b_soldier_g'])
    put(D['b_soldier_v'], (0, 0, .8))
    look.light((1.6, 2.6, 2.2), (0, 1.1, 0), 150, 1.0, (1, .93, .84))
    look.light((-1.6, 1.6, .6), (0, 1, 0), 60, 1.5, (.75, .85, 1))
    g = D['b_soldier_grip'][0]
    a, f = g[3:6], g[6:9]
    Q = np.cross(f, a)
    for d in ((0, 0, 0), (0, 0, .8)):
        c = g[:3] + d - f * .03
        for w in (Q, -Q, a * .9 + f * .4):
            snap(c + w * .5, c, 75, (400, 400), 8)
    look.sheet(ps, out, 6)
else:
    for i, b in enumerate(('soldier', 'hero', 'giant', 'elder', 'woman', 'amazon')):
        put(D[f'b_{b}_v'], (i * 1.15 - 2.9, 0, 0))
    look.light((2, 4, 4.5), (0, 1, 0), 420, 2.0, (1, .93, .84))
    look.light((-4, 2, 1), (0, 1, 0), 160, 2, (.75, .85, 1))
    snap((0, 1.05, 9), (0, .93, 0), 46, (1500, 500), 10)
    look.sheet(ps, out, 1)
