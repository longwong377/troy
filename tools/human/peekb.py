"""python peekb.py out.png [mm] [views] : the whole figure in clay"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
import look  # noqa: E402
from body import FIGURES, body  # noqa: E402
from sdf import skin  # noqa: E402

out, h = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 3.0
views = sys.argv[3].split(',') if len(sys.argv) > 3 else ['f', 'q', 's', 'b']
t = time.time()
who = sys.argv[4] if len(sys.argv) > 4 else 'soldier'
c, info = body(FIGURES[who][0], **FIGURES[who][1])
R = c.pack()
v, f = skin(R, (-.75, -.01, -.24), (.75, 1.82, .42), h * 1e-3)
print(len(R), 'forms', len(v), 'verts', round(time.time() - t, 1), 's', flush=True)
s = look.reset()
look.mesh('body', v, f, look.clay())
look.light((1.6, 2.6, 2.2), (0, 1.1, 0), 150, 1.0, (1, .93, .84))
look.light((-2.6, 1.6, .6), (0, 1, 0), 40, 1.5, (.75, .85, 1))
look.light((-.6, 2.4, -2.4), (0, 1.1, 0), 90, 1.2)
W = info['hand1']['wrist']
F, T, Q = info['hand1']['axes']
M = W + F * .09
V = dict(f=((0, 1.0, 5.2), (0, .9, 0), 85), q=((3.2, 1.2, 4.0), (0, .9, 0), 85), s=((5.2, 1.0, 0), (0, .9, 0), 85), b=((0, 1.2, -5.2), (0, .9, 0), 85),
         h=(M - Q * .55 + T * .15, M, 80), n=((.35, 1.5, .75), (0, 1.52, 0), 70), p=(M + Q * .55 + T * .1, M, 80), g=((.55, .45, .75), (.2, .06, .06), 80), t=((.5, 1.45, 1.6), (0, 1.25, 0), 70), k=((.9, 1.5, -1.5), (0, 1.25, 0), 70), l=((.9, .55, 1.5), (.13, .5, 0), 70))
ps = []
for k in views:
    p, a, z = V[k]
    ps.append(f'{out}.{k}.png')
    look.shoot(ps[-1], p, a, z, (400, 560), 8)
look.sheet(ps, out, len(ps))
print(round(time.time() - t, 1), 's')
