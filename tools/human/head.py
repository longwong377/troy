"""The head, form by form, the way a sculptor lays it down: skull, jaw, muscle, fat, then the features.

Written in millimetres from the point between the pupils (x to his left, y up, z forward from the front of the eyes).
The proportions are ordinary anthropometry for a grown man; `p` bends them for other people."""
import numpy as np

from sdf import ADD, CUT, Clay

EYE = np.array([31.0, 0.0, -13.0])
EYE_R = 12.3


def curve_mouth(x):
    """where the lips meet: height and depth across the mouth"""
    t = np.clip(np.abs(x) / 26., 0, 1)
    return -68.2 + 1.2 * t ** 2 - .9 * np.exp(-(x / 5.) ** 2) - 1.0 * t ** 6, 10.0 - 13.5 * t ** 2.2


class MM:
    """writes into Clay in millimetres about an origin"""

    def __init__(self, clay, origin, scale=1.0):
        self.c, self.o, self.s = clay, np.asarray(origin, float), scale * 1e-3

    def P(self, p):
        return self.o + np.asarray(p, float) * self.s

    def cone(self, a, b, ra, rb, k=8, op=ADD, tag=''):
        self.c.cone(self.P(a), self.P(b), ra * self.s, rb * self.s, k * self.s, op, tag)

    def egg(self, c, r, k=8, rot=None, op=ADD, tag=''):
        self.c.egg(self.P(c), np.asarray(r, float) * self.s, k * self.s, rot, op, tag)

    def slab(self, c, r, round_=3, k=8, rot=None, op=ADD, tag=''):
        self.c.slab(self.P(c), np.asarray(r, float) * self.s, round_ * self.s, k * self.s, rot, op, tag)

    def path(self, pts, rad, k=8, op=ADD, tag='', n=None):
        self.c.path([self.P(p) for p in pts], np.asarray(rad, float) * self.s, k * self.s, op, tag, n)


def skull(m):
    m.egg((0, 38, -92), (74, 77, 96), 6)
    m.egg((0, 38, -53), (60, 60, 57), 34)              # frontal bone
    m.egg((0, 14, -122), (70, 56, 66), 26)             # occiput
    for s in (1, -1):
        m.egg((s * 25, 46, -15), (20, 17, 11), 30)     # frontal eminence
        m.egg((s * 57, 16, -62), (11, 32, 34), 26, (0, -s * 8, 0))  # temporalis


def face(m):
    m.egg((0, -34, -48), (52, 56, 52), 24)             # maxilla
    m.egg((0, -74, -42), (42, 30, 42), 26)             # floor of the mouth
    for s in (1, -1):
        # jaw: angle, body, chin
        m.path([(s * 57, -18, -78), (s * 52, -52, -76), (s * 47, -73, -64), (s * 38, -90, -36), (s * 22, -100, -14), (s * 8, -103, -8)], [8, 9, 9, 9.5, 10.5, 11], 22, n=12)
        m.egg((s * 50, -44, -58), (11, 33, 22), 28, (14, 0, -s * 8))        # masseter
        # cheekbone and its arch
        m.path([(s * 31, -29, -10), (s * 46, -25, -20), (s * 58, -18, -42), (s * 63, -12, -74)], [9, 10.5, 7, 4], 30, n=9)
        m.egg((s * 33, -50, -17), (18, 24, 17), 24)     # cheek fat
        # brow ridge, thickest over the inner half of the eye, turning down outside it
        m.path([(s * 6, 17, 0), (s * 20, 19, 1), (s * 36, 19, -5), (s * 49, 12, -16), (s * 53, 0, -25)], [7, 7.6, 7.2, 6.5, 6], 18, n=12)
    m.egg((0, 19, 1), (10, 9, 7), 14)                  # glabella
    m.egg((0, -100, -6), (18, 13, 14), 14)            # chin
    for s in (1, -1):
        m.egg((s * 7.5, -102, 0), (8, 8, 7), 10)


def sockets(m):
    for s in (1, -1):
        m.egg((s * 32, -1, 4), (19, 13.5, 14), 11, (0, s * 16, 0), CUT)
        m.egg((s * 15, 0, 3), (6, 11, 9), 9, None, CUT)   # beside the bridge


def nose(m):
    m.path([(0, 11, 2.5), (0, -3, 6), (0, -17, 14), (0, -31, 21.5)], [6.4, 5.4, 6.0, 7.8], 12, n=9)   # bone, then gristle
    for s in (1, -1):
        m.path([(s * 5, 4, -4), (s * 8, -14, 2), (s * 9, -31, 9)], [5.5, 7, 8.5], 13, n=6)         # side wall
        m.egg((s * 3.6, -36, 25), (6.6, 7, 7.4), 7)                                               # the two domes of the tip
        m.path([(s * 7, -35, 19), (s * 11.8, -36.5, 14.5), (s * 14.2, -41, 9.5), (s * 12.6, -45.8, 6.5)], [5, 5.0, 4.6, 3.4], 7, n=9)  # wing
    m.path([(0, -40, 26), (0, -45, 19.5), (0, -48, 12)], [3.6, 3.0, 4.4], 5, n=6)                  # between the nostrils
    for s in (1, -1):
        m.path([(s * 5.6, -48.5, 20.5), (s * 7.8, -45.8, 15.5), (s * 7.6, -39, 13)], [2.2, 3.0, 2.4], 2.4, CUT, n=6)
        m.path([(s * 14.0, -30, 12.5), (s * 19.4, -36, 8.5), (s * 20.4, -44, 3.8)], [.1, .9, .8], 7, CUT, n=6)  # the crease round the wing


def mouth(m):
    m.egg((0, -66, -15), (32, 27, 24.5), 18)           # the ring muscle over the teeth
    m.path([(0, -51, 14.5), (0, -59.5, 14.5)], [1.8, 2.6], 7, CUT, n=2)   # philtrum
    X = np.linspace(-1, 1, 17)
    up, lo, ru, rl = [], [], [], []
    for t in X:
        a = abs(t)
        y, z = curve_mouth(t * 25.5)
        bow = np.exp(-((a - .2) / .15) ** 2)
        up.append((t * 25.5, y + 3.7 * (1 - a ** 1.8) + 1.3 * bow, z - .7 + .8 * bow - 1.4 * a))
        ru.append(.9 + 3.7 * (1 - a ** 2.0))
        lo.append((t * 24.5, y - 5.1 * (1 - a ** 1.8) - .6 * np.exp(-((a - .32) / .2) ** 2), z - 1.7 - 1.3 * a))
        rl.append(.9 + 4.7 * (1 - a ** 2.0))
    m.path(up, ru, 4.0, tag='lip', n=32)
    m.path(lo, rl, 4.0, tag='lip', n=32)
    m.egg((0, -88, 9.5), (17, 4.5, 6), 12, None, CUT)     # under the lower lip
    for s in (1, -1):
        m.egg((s * 30, -70, 1), (3.5, 6, 3), 9, None, CUT)     # corners sit in a small hollow
        m.path([(s * 21, -42, 5), (s * 29, -54, 3), (s * 34, -66, -3)], [.15, .25, .1], 8, CUT, n=8)   # from the wing of the nose toward the corner of the mouth
    # the line between the lips, open behind into the mouth
    pts = [(t * 25.5, *curve_mouth(t * 25.5)) for t in X]
    taper = 1 - np.abs(X) ** 5
    for dz in np.arange(5.2, -9, -1.25):
        m.path([(x * (.98 - .002 * (5 - dz)), y, z + dz) for x, y, z in pts], (.1 if dz > 1 else .35) + (.9 if dz > 1 else .65) * taper, 1.2 if dz > 3.5 else .7, CUT, n=32)
    m.egg((0, -66, -22), (23, 14, 18), 2, None, CUT, 'mouth')


def lid(which, t, r):
    """a point on the edge of a lid, on a ball of radius r; t runs 0..1 from the inner corner outward"""
    from sdf import LL, LU, LX
    th, v = np.interp(t * 27, np.arange(28), LX) / 1.015, np.interp(t * 27, np.arange(28), LU if which else LL) / 1.32
    c = np.sqrt(1 - v * v)
    return np.array([np.sin(th) * c, v, np.cos(th) * c]) * r


def lids(m):
    T = np.linspace(.02, .98, 13)
    for s in (1, -1):
        f = np.array([s, 1, 1])
        E = EYE * f
        m.egg(E, (EYE_R + 2.0,) * 3, 7)
        m.egg(E + f * (2, 9.5, 7.5), (15, 5, 5.5), 6, (0, s * 14, 0))                              # the brow's fat, hanging over the lid
        # a rounded rim along each lid, the crease above and the shallow trough below
        m.path([E + f * lid(1, t, EYE_R + 1.1) + (0, .9, 0) for t in T], [.8] + [1.25] * 11 + [.8], 2.2, n=24)
        m.path([E + f * lid(0, t, EYE_R + .9) + (0, -.8, 0) for t in T], [.8] + [1.1] * 11 + [.8], 2.2, n=24)
        m.path([E + f * lid(1, t, EYE_R + 2.7) + (0, 3.0 + 1.6 * np.sin(t * 3.14), -1.2) for t in T], [.25, .5] + [.7] * 9 + [.5, .25], 2.6, CUT, n=24)
        m.path([E + f * lid(0, t, EYE_R + 2.6) + (0, -4.2 - 1.5 * np.sin(t * 3.14), -1) for t in T], [.2, .3] + [.45] * 9 + [.3, .2], 3.5, CUT, n=24)
        m.c.slit(m.P(E), EYE_R * m.s, .9 * m.s, s)
        m.egg(E, (EYE_R + .2,) * 3, .4, None, CUT)        # the ball itself is a separate piece
        m.egg(E + f * (-14.6, -1.9, 7.2), (2.4, 1.7, 1.7), 1.0)  # the pink of the inner corner


def ears(m):
    for s in (1, -1):
        f = lambda x, y, z: (s * x, y, z)
        # turned out from the head and leaning back
        O = np.array([73, -9, -93.])
        ax_b = np.array([.42, .10, -.90])       # backward along the ear
        ax_u = np.array([.10, .98, -.16])       # upward
        ax_o = np.cross(ax_u, ax_b)             # outward
        ax_o = ax_o if ax_o[0] > 0 else -ax_o
        E = lambda b, u, o=0.: tuple(np.array([s, 1, 1]) * (O + ax_b * b + ax_u * u + ax_o * o))
        R = np.stack([np.array([s, 1, 1]) * a for a in (ax_b, ax_u, ax_o)])
        m.egg(E(11, 2, 0), (16, 27, 2.6), 4, R)
        m.egg(E(4.5, -21, -.4), (8, 10, 3.0), 8, R)                                                    # lobe
        m.path([E(3, 5, 2.4), E(5, 17, 2.6), E(10, 27.5, 2.8), E(19, 28, 3), E(26, 18, 3), E(26, 3, 2.6), E(20, -11, 2), E(12, -20, 1.6)], [1.9, 2.5, 2.9, 3.0, 2.8, 2.4, 2.1, 2.0], 1.8, n=28)  # helix
        m.path([E(9, 16, 1.8), E(15, 13, 2.8), E(18.5, 3, 3), E(16, -8, 2.8), E(10, -14, 2.6)], [1.7, 2.3, 2.5, 2.4, 2.2], 1.8, n=16)   # antihelix
        m.path([E(17, 20, 1.6), E(15.5, 13, 2.6)], [1.4, 2.0], 1.8, n=3)
        m.egg(E(9, -1, 3.4), (6.6, 9.5, 5.4), 2.2, R, CUT)                                           # the bowl
        m.path([E(12, 23, 2.6), E(20.5, 20, 2.8), E(22.3, 6, 2.8), E(18.8, -6, 2.6)], [1.4, 1.5, 1.4, 1.0], 1.8, CUT, n=14)            # the gutter inside the rim
        m.egg(E(0.5, -2, 3), (2.6, 5, 3), 2.2, R)                                                    # tragus
        m.egg(E(8, -14, 3), (3, 2.6, 2.4), 1.8, R)
        m.path([E(-3, -10, -4), E(-3, 14, -4)], [3, 3], 6, n=2)


def neck(m, g=1.0, w=1.0):
    m.path([(0, -46, -92), (0, -105, -92), (0, -160, -102), (0, -205, -110)], np.array([48, 49, 52, 60]) * g, 26, n=9)
    for s in (1, -1):
        m.path([(s * 60, -34, -103), (s * 51 * g, -80, -90 + 2 * g), (s * 36 * g, -135, -94 + 18 * g), (s * 18 * g, -186, -94 + 18 * g), (s * 10, -212, -88 + 8 * g)], np.array([8, 12, 12.5, 8.5, 5.5]) * g, 17, n=16)   # sternomastoid
        m.path([(s * 17, -8, -160), (s * 25, -70, -136), (s * 42, -135, -134), (s * 86 * w, -186, -136), (s * 140 * w, -205, -136)], np.array([13, 19, 24, 24, 16]) * g, 26, n=16)  # trapezius
        m.path([(s * 45, -120, -100), (s * 60 * w, -170, -100), (s * 74 * w, -205, -95)], np.array([14, 15, 15]) * g, 22, n=6)   # scalenes
    m.path([(0, -98, -32), (0, -118, -96 + 48 * g), (0, -142, -98 + 44 * g), (0, -170, -101 + 33 * g), (0, -206, -106 + 20 * g)], np.array([12, 12, 13, 13, 13]) * g, 20, n=12)
    if g > .9:
        m.egg((0, -141, -45), (6.5, 9, 7), 11, (-14, 0, 0))   # Adam's apple
    m.egg((0, -104, -48), (32, 12, 34), 24)             # under the chin


def head(clay, origin, scale=1.0, with_neck=True, girth=1.0, wide=1.0):
    m = MM(clay, origin, scale)
    skull(m)
    face(m)
    if with_neck:
        neck(m, girth, wide)
    sockets(m)
    mouth(m)
    nose(m)
    lids(m)
    ears(m)
    return m
