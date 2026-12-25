"""The body below the head: bones first, then each muscle from where it begins to where it ends.

Metres; the figure stands with its arms half lowered, elbows a little bent, palms in. Every form hangs on the joints,
so a taller, broader or older body is the same drawing over other bones."""
import numpy as np

from head import head
from sdf import ADD, CUT, Clay

N = lambda a: np.asarray(a, float) / np.linalg.norm(a)

MAN = dict(pelvis=(0, .9736, .0071), spine1=(0, 1.0598, -.0254), spine2=(0, 1.1206, -.0158), spine3=(0, 1.1822, -.0242), neck=(0, 1.535, .0152), head=(0, 1.6332, .0473),
           clav=(.0234, 1.4588, .0276), uarm=(.2100, 1.4302, .0060), farm=(.3900, 1.2348, .0100), hand=(.5275, 1.1051, .2025), thigh=(.1060, .9669, -.0036), calf=(.1440, .5257, .0312), foot=(.1903, .0737, .0082), toe=(.2034, .0184, .1387))


def frame(a, b, front=(0, 0, 1)):
    """along the limb, to the front of it, and out to its side"""
    d = N(np.subtract(b, a))
    f = N(np.asarray(front) - d * np.dot(front, d))
    return d, f, np.cross(f, d)


class Limb:
    def __init__(self, c, a, b, front, side, girth=1.0):
        self.c, self.a, self.b, self.s, self.g = c, np.asarray(a, float), np.asarray(b, float), side, girth
        self.L = np.linalg.norm(self.b - self.a)
        self.d, self.f, o = frame(a, b, front)
        self.o = o * (1 if o[0] * side > 0 else -1)  # outward, away from the middle of the body

    def P(self, t, f=0., o=0.):
        return self.a + self.d * self.L * t + self.f * f + self.o * o

    def run(self, pts, rad, k=.016, op=ADD, n=None):
        """a muscle: points are (how far along, forward, outward)"""
        self.c.path([self.P(*p) for p in pts], np.asarray(rad) * self.g, k, op, n=n or 4 * (len(pts) - 1))

    def rot(self):
        return np.stack([self.o, self.d, self.f])


def torso(c, J, p):
    m, fat, w = p['muscle'], p['fat'], p['wide']
    pel, s1, s3, nk = (np.asarray(J[k]) for k in ('pelvis', 'spine1', 'spine3', 'neck'))
    # heights as parts of the way from the hip joint to the pit of the neck
    H, T = pel[1], J['clav'][1]
    Y = lambda t: H + (T - H) * t
    u = (T - H) / .4852  # how long this trunk is beside the one these numbers were taken from
    z0 = p.get('z', 0.)
    w = J['uarm'][0] / .21 * w
    WD = lambda y: w + (p['hip'] - w) * float(np.clip((1.22 - y) / .2, 0, 1))         # shoulders and hips are measured apart
    V = lambda x, y, z: np.array([x * WD(y), H + (y - .9736) * u, z + z0])
    egg = lambda q, r, k=.02, rot=None, op=ADD: c.egg(V(*q), np.asarray(r) * (WD(q[1]), u, 1), k, rot, op)
    egg((0, 1.285, -.004), (.146, .185, .104), .02)                    # ribs
    egg((0, 1.395, -.006), (.150, .088, .090), .05)
    egg((0, 1.12, .004), (.124 + .02 * fat, .17, .088 + .02 * fat), .05)   # belly
    egg((0, .985, .002), (.150, .105, .100), .05)                      # hips
    if fat > .35 and not p['bust']:
        egg((0, 1.09, .05), (.12, .12, .075 + .03 * fat), .06)
    for s in (1, -1):
        X = lambda *q: V(s * q[0], q[1], q[2])
        path = lambda pts, r, k=.02, op=ADD, n=None: c.path([X(*q) for q in pts], r, k, op, n=n)
        E = lambda q, r, k=.02, rot=None, op=ADD: c.egg(X(*q), np.asarray(r) * (WD(q[1]), u, 1), k, None if rot is None else (rot[0], s * rot[1], s * rot[2]), op)
        # chest
        if p['bust']:
            E((.080, 1.040, .010), (.066, .085, .078), .05)
            E((.076, 1.315, .068), (.074, .062, .034), .045, (8, 16, 0))
            E((.082, 1.292, .088), (.056, .054, .046), .035, (10, 14, 0))
            path([(.10, 1.35, .062), (.155, 1.385, .045), (.20, 1.375, .02)], [.022, .022, .014], .03)
        else:
            E((.074, 1.350, .072), (.080, .060, .032 * m + .006), .022, (6, 20, 12))
            path([(.085, 1.372, .078), (.135, 1.395, .070), (.183, 1.392, .042), (.215, 1.372, .020)], [.026 * m, .028 * m, .024 * m, .013], .024)
            path([(.09, 1.325, .082), (.14, 1.345, .068), (.183, 1.372, .038)], [.022 * m, .025 * m, .02 * m], .022)
        E((.165, 1.415, .000), (.062, .064, .058), .045)                  # what fills the shoulder girdle
        path([(.05, 1.415, .062), (.115, 1.435, .056), (.165, 1.44, .035)], [.026, .030, .026], .032)
        # collar bone
        path([(.016, 1.452, .056), (.07, 1.460, .066), (.125, 1.474, .050), (.180, 1.487, .012)], [.0095, .0075, .0075, .009], .013, n=12)
        # flat of the belly: four pairs of blocks and the gutter outside them
        a = max(0., 1.15 * m - .9 * fat)
        for y, h, z in () if a < .5 else ((1.248, .030, .0985), (1.188, .030, .0935), (1.130, .031, .0905), (1.055, .052, .0890)):
            E((.034, y, z - .012 + .02 * fat), (.0315, h * 1.02, .0085 + .0070 * a), .012, (0, 9, 2))
        if a > .5:
            path([(.071, 1.27, .100), (.072, 1.17, .092), (.066, 1.08, .092), (.045, 1.0, .098)], [.003, .003, .003, .002], .022, CUT, 9)
        # flanks, and the fold that runs down to the groin
        path([(.130, 1.225, .020), (.131, 1.14, .020), (.128, 1.07, .030), (.112, 1.035, .052)], [.028, .031 + .012 * fat, .032 + .014 * fat, .022], .028, n=9)
        path([(.140, 1.035, .050), (.105, .995, .082), (.055, .945, .088)], [.002, .003, .002], .02, CUT, 8)
        # the saw teeth of the ribs
        for i in range(4 if fat < .25 else 0):
            E((.126 - .004 * i, 1.292 - .028 * i, .054 + .004 * i), (.026, .011, .0085 * m), .021, (0, 40, 24))
        # back
        path([(.050, 1.09, -.074), (.100, 1.20, -.058), (.142, 1.31, -.032), (.190, 1.372, -.004)], [.026, .040 * m, .048 * m, .022], .048, n=12)
        path([(.115, 1.13, -.030), (.140, 1.24, -.020), (.160, 1.335, -.012)], [.030, .038 * m, .036 * m], .045, n=8)   # latissimus
        path([(.030, .985, -.082), (.034, 1.10, -.070), (.036, 1.22, -.078), (.036, 1.36, -.094)], [.026, .030, .027, .022], .024, n=12)              # beside the spine
        E((.100, 1.355, -.074), (.060, .074, .028 * m), .03, (4, -16, -14))                                                                        # shoulder blade
        path([(.012, 1.30, -.100), (.030, 1.38, -.100), (.075, 1.445, -.078), (.150, 1.485, -.030)], [.016, .028 * m, .028 * m, .016], .03, n=12)     # trapezius
        path([(.085, 1.435, -.092), (.150, 1.468, -.052), (.192, 1.486, -.010)], [.007, .008, .009], .016, n=8)                                      # spine of the blade
        # seat
        E((.078, .955, -.062), (.078, .083, .062), .022, (0, 0, 8))
        E((.120, 1.020, -.016), (.040, .062, .062), .034)
    c.path([V(0, 1.02, -.108), V(0, 1.15, -.104), V(0, 1.30, -.118), V(0, 1.44, -.118)], [.004, .005, .005, .003], .032, CUT, n=12)     # the furrow of the spine
    c.egg(V(0, 1.452, .020), (.050, .030, .040), .035)                                                                               # root of the neck
    c.path([V(0, 1.41, .094), V(0, 1.30, .112), V(0, 1.2, .110), V(0, 1.10, .106)], [.003, .004, .0025, .002], .022, CUT, n=12)       # and of the breastbone and belly
    c.egg(V(0, 1.088, .104 + .02 * fat), (.0045, .0065, .010), .009, None, CUT)                                                      # navel
    c.path([V(0, .955, -.135), V(0, .90, -.11), V(0, .865, -.05)], [.002, .003, .004], .018, CUT, n=8)
    c.egg(V(0, .925, .055), (.05, .05, .045), .04)


def arm(c, J, p, s):
    m, g, fat = p['muscle'], p['limb'], p['fat']
    f = np.array([s, 1, 1])
    S, E, W = (np.asarray(J[k]) * f for k in ('uarm', 'farm', 'hand'))
    A = Limb(c, S, E, (0, 0, 1), s, g)
    A.run([(-.06, 0, -.004), (.2, 0, 0), (.6, 0, 0), (1, 0, 0)], np.array([.050, .040, .036, .031]) + .008 * fat, .035)
    # deltoid: front, middle and back heads closing on the outside of the bone
    A.run([(-.17, .036, -.012), (.10, .034, .010), (.34, .014, .020), (.50, .002, .018)], [.016, .029 * m, .026 * m, .010], .020, n=12)
    A.run([(-.20, .002, .010), (.06, .002, .026), (.30, .000, .026), (.50, -.002, .018)], [.016, .031 * m, .028 * m, .010], .020, n=12)
    A.run([(-.17, -.040, -.012), (.10, -.032, .008), (.34, -.014, .020), (.50, -.004, .018)], [.016, .028 * m, .025 * m, .010], .020, n=12)
    # biceps, and what lies under and behind it
    A.run([(.12, .012, -.010), (.36, .020, -.007), (.62, .023, -.005), (.84, .018, -.002), (1.02, .016, .002)], [.014, .028 * m, .034 * m, .025 * m, .009], .014, n=16)
    A.run([(.50, .004, .020), (.75, .010, .021), (.96, .012, .012)], [.012, .021 * m, .014], .014)
    A.run([(.10, -.018, -.016), (.42, -.026, -.013), (.66, -.022, -.012), (.94, -.014, -.004)], [.018, .031 * m, .026 * m, .013], .014, n=12)
    A.run([(.14, -.016, .012), (.42, -.024, .015), (.62, -.021, .012), (.90, -.018, .002)], [.018, .032 * m, .027 * m, .013], .014, n=12)
    c.egg(A.P(1.0, -.021, 0), np.array([.015, .021, .013]) * g, .014, A.rot())            # point of the elbow
    c.egg(A.P(.97, .0, -.026), (.012, .015, .012), .016, A.rot())
    # forearm: thick over the upper third, narrowing to a flat wrist. The hand's own directions carry the flatness.
    F, T, Q = hand_axes(E, W, s)
    B = Limb(c, E, W, T, s, g)
    pal = N(np.cross(B.d, B.f)) * (1 if np.dot(np.cross(B.d, B.f), Q) > 0 else -1)       # toward the palm side
    R = lambda t, th, q: B.P(t) + B.f * th + pal * q
    fp = lambda pts, r, k=.012, n=None: c.path([R(*q) for q in pts], np.asarray(r) * g, k, n=n or 4 * (len(pts) - 1))
    fp([(0, 0, 0), (.3, 0, 0), (.8, 0, 0), (1.0, 0, 0)], np.array([.033, .034, .0225, .0205]) + np.array([.004, .006, .003, 0]) * fat, .024)
    fp([(-.18, .012, -.012), (.10, .020, .002), (.35, .021, .006), (.62, .018, .003), (.9, .017, 0)], [.012, .021 * m, .020 * m, .013, .009], .013, 16)   # brachioradialis
    fp([(-.02, -.008, .013), (.18, -.008, .018), (.42, -.004, .015), (.72, -.002, .011), (.97, 0, .010)], [.016, .024 * m, .021 * m, .013, .0085], .014, 16)      # flexors
    fp([(.0, -.004, -.014), (.18, -.002, -.019), (.42, .001, -.016), (.72, .001, -.011), (.98, 0, -.010)], [.014, .021 * m, .0185 * m, .012, .009], .014, 16)     # extensors
    fp([(-.02, -.018, -.006), (.25, -.021, .002), (.6, -.017, .002), (.98, -.017, -.002)], [.012, .016 * m, .012, .0100], .013, 12)                             # along the ulna
    fp([(.99, .018, -.002), (1.02, .018, -.002)], [.010, .009], .012)
    c.egg(R(.95, -.019, -.007), (.0085,) * 3, .010)                                        # knob of the ulna
    for th in (.0045, -.004):
        fp([(.74, th, .0185), (.97, th * .8, .0185)], [.0022, .0024], .007, 4)             # tendons
    return hand(c, W, (F, T, Q), p, s)


def hand_axes(E, W, s):
    F = np.array([s * .523, -.644, .558])
    T = np.array([-s * .242, .516, .822])
    F = N(F)
    T = N(T - F * np.dot(F, T))
    return F, T, np.cross(F, T) * s    # toward the fingers, toward the thumb, out of the palm


FING = dict(index=((92, 27), (43, 26, 22), 9.0, 5), middle=((95, 7.5), (47, 29, 23), 9.2, 0.5), ring=((90, -11), (43, 27, 23), 8.6, -4), pinky=((81, -28), (34, 20, 20), 7.6, -10))


def hand(c, W, ax, p, s):
    F, T, Q = ax
    k = p['hand'] * 1e-3
    P = lambda f, t, q=0.: W + (F * f + T * t + Q * q) * k
    R = np.stack([F, T, Q])
    path = lambda pts, r, kk=5, op=ADD, n=None, tag='': c.path([P(*q) for q in pts], np.asarray(r, float) * k, kk * k, op, tag, n)
    J = {}
    path([(0, 0, -1), (30, 0, 0)], [19, 17], 16, n=3)
    path([(4, 9, 0), (22, 14, 0)], [15, 14], 14, n=2)
    path([(4, -10, 0), (22, -14, 0)], [13, 13], 14, n=2)
    for name, ((f, t), (a, b, d), r, splay) in FING.items():
        z = dict(index=-2.5, middle=-4, ring=-3, pinky=-.5)[name]
        path([(16, t * .52, -1), (f * .6, t * .82, z), (f, t, z)], [12, 11.5, r + 2.0], 12, n=6)                          # bones of the palm
        an = np.radians(splay)
        D = F * np.cos(an) + T * np.sin(an)
        B = lambda deg, v: v * np.cos(np.radians(deg)) + Q * np.sin(np.radians(deg))    # the least bend, so the knuckles have a side to fold to
        q0 = P(f, t, z)
        q1 = q0 + B(3, D) * a * k
        q2 = q1 + B(7, D) * b * k
        q3 = q2 + B(9, D) * d * k
        J[name] = (q0, q1, q2, q3)
        kk = k
        c.path([q0, q0 + (q1 - q0) * .5, q1], np.array([r + .5, r - 1.1, r - .3]) * kk, 7 * kk, n=6)
        c.path([q1, q1 + (q2 - q1) * .5, q2], np.array([r - .3, r - 1.3, r - .9]) * kk, 3 * kk, n=6)
        c.path([q2, q2 + (q3 - q2) * .45, q3 - B(9, D) * 6.2 * kk], np.array([r - .9, r - 1.2, r - 1.9]) * kk, 3 * kk, n=6)
        Tn = N(T - D * np.dot(T, D))
        for q, rr in ((q0, r + .8), (q1, r - .2), (q2, r - 1.2)):                          # knuckles stand out behind
            c.egg(q - Q * (3.4 if rr > r else 2.2) * kk, np.array([rr * .85, rr * .8, rr * .62]) * kk, 5 * kk, np.stack([D, Tn, Q]))
        for q, e in ((q1, .5), (q2, .5)):                                                 # creases on the inside of each joint
            c.path([q + Q * (r + .6) * kk - Tn * 5 * kk, q + Q * (r + .6) * kk + Tn * 5 * kk], [e * kk] * 2, 2.2 * kk, CUT, n=1)
        nail(c, q3 - B(9, D) * 7.4 * kk - np.cross(Tn, B(9, D)) * 0, B(9, D), Tn, -N(np.cross(np.cross(B(9, D), Q), B(9, D)) * 1) * -1, (r - 2.0) * kk, kk, s)
    # thumb
    b0, b1, b2, b3 = P(17, 23, 7), P(47, 44, 13), P(77, 57, 15), P(103, 64, 14)
    J['thumb'] = (b0, b1, b2, b3)
    path([(12, 14, 8), (30, 29, 13), (46, 41, 14)], [13, 16.5, 12.5], 11, n=8)                                             # ball of the thumb
    path([(14, -16, 7), (40, -24, 8), (62, -25, 6)], [12, 12.5, 9], 11, n=8)                                               # heel of the hand
    c.path([b0, b1, b1 + (b2 - b1) * .5, b2], np.array([13, 11.4, 9.6, 9.9]) * k, 7 * k, n=9)
    c.path([b2, b2 + (b3 - b2) * .45, b3 - N(b3 - b2) * 7.5 * k], np.array([9.9, 10.0, 7.6]) * k, 3 * k, n=6)
    dT = N(b3 - b2)
    up = N(-Q * .55 + T * .75 - dT * np.dot(-Q * .55 + T * .75, dT))
    nail(c, b3 - dT * 8.8 * k, dT, np.cross(up, dT), up, 7.8 * k, k, s)
    path([(44, 22, 1), (66, 30, 0), (74, 32, 2)], [9, 7, 5], 9, n=5)                                                      # web of the thumb
    path([(28, 14, 17), (56, 6, 15.5), (78, 4, 13.5)], [3, 4, 3], 12, CUT, n=6)                                            # hollow of the palm
    path([(30, 12, 17.5), (52, 18, 16.5), (66, 30, 11)], [.5, .6, .5], 3.5, CUT, n=8)
    path([(62, 30, 11), (66, 8, 14.5), (60, -20, 16)], [.5, .6, .5], 3.5, CUT, n=8)
    path([(78, 14, 11), (73, -8, 13), (66, -33, 9)], [.5, .6, .5], 3.5, CUT, n=8)
    J['wrist'] = W
    J['axes'] = (F, T, Q)
    return J


def nail(c, tip, d, side, up, w, k, s):
    """a curved plate let into the back of the fingertip; `up` points away from the pad"""
    R = np.stack([N(d), N(side), N(up)])
    c.egg(tip - N(d) * .8 * k + N(up) * w * .50, (6.0 * k, w * .80, w * .56), .7 * k, R, tag='nail')


def leg(c, J, p, s):
    m, g, fat = p['muscle'], p['leg'], p['fat']
    f = np.array([s, 1, 1])
    H, K, A, T = (np.asarray(J[k]) * f for k in ('thigh', 'calf', 'foot', 'toe'))
    U = Limb(c, H, K, (0, 0, 1), s, g)
    U.run([(-.02, 0, 0), (.3, 0, 0), (.8, -.002, 0), (1.0, -.004, 0)], np.array([.080, .076, .051, .046]) + np.array([.014, .022, .014, .005]) * fat, .035)
    U.run([(-.08, .030, .010), (.22, .044, .008), (.52, .044, .004), (.76, .034, .002), (.93, .032, 0)], [.022, .042 * m, .043 * m, .026, .014], .020, n=16)      # rectus femoris
    U.run([(.02, .004, .042), (.30, .016, .046), (.58, .016, .040), (.80, .012, .030), (.93, .014, .020)], [.034, .043 * m, .040 * m, .026 * m, .012], .020, n=16)     # vastus lateralis
    U.run([(.40, .026, -.028), (.66, .024, -.032), (.84, .017, -.030), (.97, .012, -.022)], [.020, .034 * m, .033 * m, .014], .016, n=12)                             # the teardrop inside the knee
    U.run([(-.02, .000, -.050), (.22, -.006, -.040), (.46, -.008, -.030), (.72, -.012, -.024)], [.044, .050, .040, .018], .032, n=12)                              # adductors
    U.run([(.06, -.040, .014), (.34, -.044, .018), (.62, -.038, .022), (.86, -.030, .028), (1.05, -.018, .034)], [.036, .042 * m, .036 * m, .020, .009], .020, n=16)  # biceps femoris
    U.run([(.06, -.040, -.016), (.34, -.045, -.014), (.62, -.038, -.016), (.86, -.030, -.024), (1.05, -.016, -.030)], [.036, .040 * m, .035 * m, .019, .009], .020, n=16)
    U.run([(-.16, .050, .050), (.05, .052, .030), (.25, .034, -.012), (.55, .008, -.046), (.90, -.010, -.038)], [.009, .014, .014, .012, .009], .018, n=20)             # sartorius, slanting across
    # knee
    c.egg(K + U.f * .043 * g + (0, .012, 0), np.array([.022, .026, .014]) * g, .014, U.rot())
    for o in (1, -1):
        c.egg(K + U.f * .008 + U.o * o * .024 * g, np.array([.024, .032, .030]) * g, .022, U.rot())
        c.egg(K + U.f * .036 * g + U.o * o * .020 * g + (0, -.022, 0), np.array([.012, .014, .010]) * g, .014, U.rot())
    L = Limb(c, K, A, (0, 0, 1), s, g)
    L.run([(0, -.004, 0), (.28, -.010, 0), (.7, -.006, 0), (.97, -.004, 0)], np.array([.044, .047, .030, .026]) + np.array([.006, .018, .008, .001]) * fat, .028)
    L.run([(.02, .034, .000), (.12, .036, -.002), (.45, .031, -.006), (.80, .018, -.008)], [.013, .012, .011, .010], .014, n=12)                                       # edge of the shin
    L.run([(.08, .018, .020), (.28, .022, .020), (.52, .018, .014), (.82, .017, .002)], [.012, .021 * m, .018 * m, .009], .014, n=12)                                 # tibialis
    L.run([(.06, -.004, .032), (.30, -.004, .032), (.60, -.010, .024), (.92, -.016, .023)], [.013, .017 * m, .015, .009], .016, n=12)                                 # along the fibula
    L.run([(-.06, -.028, -.018), (.14, -.040, -.024), (.32, -.040, -.022), (.47, -.032, -.014), (.62, -.030, -.004)], [.018, .038 * m, .041 * m, .027, .012], .018, n=16)   # calf, inner head hangs lower
    L.run([(-.06, -.028, .016), (.12, -.039, .020), (.27, -.039, .019), (.41, -.032, .012), (.58, -.030, .002)], [.018, .035 * m, .037 * m, .025, .012], .018, n=16)
    L.run([(.30, -.018, 0), (.55, -.024, 0), (.78, -.025, 0)], [.036, .032, .017], .022)
    c.path([L.P(.62, -.031), L.P(.84, -.033), L.P(1.0, -.040), A + (0, -.035, -.044)], np.array([.013, .0085, .0095, .014]) * g, .013, n=12)                              # the tendon to the heel
    c.egg(L.P(.985, -.002, -.030 * g), np.array([.012, .017, .015]) * g, .013, L.rot())
    c.egg(L.P(1.02, -.008, .029 * g), np.array([.011, .018, .013]) * g, .013, L.rot())
    return foot(c, A, T, p, s)


def foot(c, A, T, p, s):
    k = p['foot'] * 1e-3
    d = N((T - A) * (1, 0, 1))                       # straight ahead along the foot
    o = np.array([d[2], 0, -d[0]]) * s
    o = o if o[0] * s > 0 else -o
    g = A[1]                                         # height of the ankle over the ground
    P = lambda f, x, y: np.array([A[0], 0, A[2]]) + d * f * k + o * x * k + np.array([0, y * k, 0])
    path = lambda pts, r, kk=12, op=ADD, n=None: c.path([P(*q) for q in pts], np.asarray(r, float) * k, kk * k, op, n=n)
    path([(-6, 0, g / k), (-10, 0, 45), (-24, 0, 27)], [29, 29, 25], 18, n=6)
    c.egg(P(-33, 0, 24), np.array([25, 24, 25]) * k, 14 * k)                          # heel
    path([(2, -4, g / k - 14), (40, -8, 52), (78, -14, 35), (112, -20, 22)], [27, 24, 19, 14], 20, n=9)         # instep
    path([(0, 6, 38), (40, 12, 36), (80, 16, 25), (108, 18, 17)], [26, 22, 17, 12], 20, n=9)
    path([(-20, 12, 18), (20, 22, 17), (60, 27, 15), (92, 31, 13)], [18, 16, 14.5, 12.5], 14, n=9)          # outer edge, flat on the ground
    c.egg(P(110, -29, 18), np.array([15, 17, 20]) * k, 14 * k)                          # ball of the foot
    path([(100, -15, 14), (104, 5, 13), (96, 26, 12)], [13.5, 12.5, 12], 14, n=6)
    path([(10, -46, 2), (45, -46, 6), (78, -44, 0)], [10, 15, 9], 20, CUT, n=6)       # the arch
    path([(18, -2, g / k + 6), (62, -10, 54.5), (108, -26, 34)], [3.2, 3, 2.6], 9, n=9)       # tendon of the great toe
    J = {}
    for i, (f, x, r, l) in enumerate(((122, -30, 11.6, 44), (124, -9.5, 8.0, 40), (119, 6, 7.6, 35), (111, 19.5, 7.2, 31), (101, 32, 7.0, 27))):
        y = r + 3.5
        a, b, e = P(f - 16, x * .95, y + 5.5), P(f + l * .36, x * (1.0 if i else .93), y + (3.8 if i else 1)), P(f + l - r, x * (.96 if i else .80), y - 2.4)
        c.path([a, b, e], np.array([r + 1.0, r - .6 if i else r - .4, r]) * k, 6 * k, n=6)
        dd = N(e - b)
        up = N(np.array([0, 1., 0]) - dd * dd[1])
        c.egg(e + dd * r * .30 * k + up * r * .52 * k, np.array([r * .62, r * .66, r * .44]) * k, .7 * k, np.stack([dd, np.cross(up, dd), up]), tag='nail')
    c.slab(P(40, 0, -30), (300 * k, 30 * k, 300 * k), 0, 5 * k, None, CUT)             # stands on flat ground
    return J


BUILD = dict(muscle=1.0, fat=0., wide=1.0, hip=1.0, neck=1.0, limb=1.0, leg=1.0, hand=1.0, foot=1.0, bust=False, head=1.0)


def scaled(J, k, **over):
    return {n: tuple(np.asarray(v) * k) for n, v in J.items()} | over


WOMAN = dict(pelvis=(0, .912, .004), spine1=(0, .990, -.022), spine2=(0, 1.048, -.014), spine3=(0, 1.108, -.020), neck=(0, 1.437, .008), head=(0, 1.535, .040),
             clav=(.0215, 1.366, .024), uarm=(.170, 1.342, .004), farm=(.334, 1.160, .008), hand=(.457, 1.040, .185), thigh=(.098, .905, -.002), calf=(.130, .492, .028), foot=(.163, .069, .008), toe=(.172, .017, .130))
HERO, GIANT, OLD = scaled(MAN, 1.02), scaled(MAN, 1.065), scaled(MAN, .985)
HERO['uarm'], HERO['farm'], HERO['hand'] = (.224, 1.462, .006), (.407, 1.262, .010), (.547, 1.130, .206)
GIANT['uarm'], GIANT['farm'], GIANT['hand'] = (.238, 1.524, .006), (.430, 1.316, .010), (.576, 1.178, .215)

FIGURES = dict(
    soldier=(MAN, {}),
    hero=(HERO, dict(muscle=1.09, limb=1.03, leg=1.02, hand=1.02, foot=1.02, head=1.01, neck=1.04)),
    giant=(GIANT, dict(muscle=1.12, fat=.7, wide=1.02, hip=1.12, limb=1.13, leg=1.13, hand=1.09, foot=1.08, head=1.045, neck=1.13)),
    elder=(OLD, dict(muscle=.76, fat=.45, hip=.98, limb=.90, leg=.92, hand=.98, foot=.985, head=.99, neck=.92)),
    woman=(WOMAN, dict(muscle=.68, fat=.50, hip=1.03, limb=.83, leg=.98, hand=.86, foot=.86, bust=True, head=.935, neck=.80)),
    amazon=(scaled(WOMAN, 1.045), dict(muscle=.88, fat=.26, hip=1.03, limb=.88, leg=.99, hand=.90, foot=.90, bust=True, head=.965, neck=.86)),
)


def parts(J, p):
    """the same figure in pieces, so that every bit of skin knows what it belongs to"""
    out = {}
    c = Clay()
    torso(c, J, p)
    o = np.asarray(J['head']) + np.array([0, .040, .100]) * p['head']
    head(c, o, p['head'], True, p['neck'], J['uarm'][0] / .21)
    out['trunk'] = c.pack()
    for s, S in ((1, 'L'), (-1, 'R')):
        c = Clay()
        arm(c, J, p, s)
        out['arm' + S] = c.pack()
        c = Clay()
        leg(c, J, p, s)
        out['leg' + S] = c.pack()
    return out


def body(J=MAN, **q):
    p = BUILD | q
    c = Clay()
    torso(c, J, p)
    out = {}
    for s in (1, -1):
        out[f'hand{s}'] = arm(c, J, p, s)
        leg(c, J, p, s)
    k = p['head']
    o = np.asarray(J['head']) + np.array([0, .040, .100]) * k
    head(c, o, k, True, p['neck'], J['uarm'][0] / .21)
    out['eye'] = o
    out['p'] = p
    return c, out
