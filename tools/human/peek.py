"""python peek.py out.png [grid mm] : the head in clay, three views"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
import look  # noqa: E402
from head import EYE, EYE_R, head  # noqa: E402
from sdf import Clay, skin  # noqa: E402

out, h = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
views = sys.argv[3].split(',') if len(sys.argv) > 3 else ['f', 'q', 's']
t = time.time()
c = Clay()
head(c, (0, 0, 0))
R = c.pack()
v, f = skin(R, (-.11, -.155, -.2), (.11, .125, .045), h * 1e-3)
print(len(R), 'forms', len(v), 'verts', round(time.time() - t, 1), 's', flush=True)
s = look.reset()
look.mesh('head', v, f, look.clay(sss=1.0))
a, b = np.meshgrid(np.linspace(0, np.pi, 33), np.linspace(0, 2 * np.pi, 49), indexing='ij')
S = np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1).reshape(-1, 3) * EYE_R * 1e-3
q = np.array([(i * 49 + j, i * 49 + j + 1, i * 49 + j + 50, i * 49 + j + 49) for i in range(32) for j in range(48)])
for sg in (1, -1):
    C = EYE * (sg, 1, 1) * 1e-3
    d = S[:, 2] / (EYE_R * 1e-3)
    col = np.where(d[:, None] > .985, (.01, .01, .01), np.where(d[:, None] > .885, (.12, .07, .03), (.75, .72, .68)))
    look.mesh('eye', S + C, q, look.clay(rough=.08, vertex=True), col=col)
look.light((.45, .45, .6), (0, 0, -.05), 9, .35, (1, .93, .84))
look.light((-.7, .1, .3), (0, 0, -.05), 3, .6, (.75, .85, 1))
look.light((-.2, .4, -.7), (0, 0, -.05), 6, .4)
V = dict(f=((0, -.02, .95), (0, -.02, -.05)), q=((.62, .02, .70), (0, -.02, -.06)), s=((.95, -.02, -.08), (0, -.02, -.08)), b=((-.5, .1, -.8), (0, -.02, -.08)), e=((.05, 0, .32), (.028, -.0, -.02)), m=((.06, -.05, .36), (0, -.05, 0)), u=((.25, -.35, .7), (0, -.03, -.03)), a=((.6, .02, -.05), (.08, -.01, -.095)))
ps = []
for k in views:
    p, a_ = V[k]
    ps.append(f'{out}.{k}.png')
    look.shoot(ps[-1], p, a_, 90 if k in 'fqsbu' else 70, (400, 500), 10)
look.sheet(ps, out, len(ps))
print(round(time.time() - t, 1), 's')
