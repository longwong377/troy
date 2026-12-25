"""Other people. A face is the first head pushed about by hand: longer here, broader there, a break in the nose.

Everything works in the head's own millimetres (see head.py), as a smooth movement of space, so the same push can be
given to every vertex and the features never come apart."""
import numpy as np

S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
G = lambda x, r: np.exp(-(x / r) ** 2)


def dist_path(q, pts):
    P = np.asarray(pts, float)
    d = np.full(len(q), 1e9)
    for a, b in zip(P[:-1], P[1:]):
        ab = b - a
        t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1)[:, None]
        d = np.minimum(d, np.linalg.norm(q - a - ab * t, axis=1))
    return d


def mirror(q):
    m = q.copy()
    m[:, 0] = np.abs(m[:, 0])
    return m


FOLD = [(19, -36, 10), (27, -50, 6), (33, -64, -2), (34, -76, -8)]         # from the wing of the nose round the mouth
BAG = [(18, -7, -3), (28, -13, -1), (40, -12, -8), (47, -7, -15)]
FROWN = [(6, 14, 11), (7, 25, 10), (6, 33, 8)]


def warp(q, f):
    if f.get('fem'):                                                       # wider eyes
        q = q + blink(q, -.20 * f['fem'])
    return _warp(q, f)


def _warp(q, f):
    """q: points in head millimetres; f: how this person differs. Returns moved points."""
    g = lambda k: f.get(k, 0.)
    x, y, z = q[:, 0].copy(), q[:, 1].copy(), q[:, 2].copy()
    ax, sg = np.abs(x), np.sign(x)
    fr = S(-70, -25, z)                                                    # the front of the head
    hd = S(-150, -115, y)                                                  # and not the neck
    d = np.zeros_like(q)
    # breadths
    d[:, 0] += x * g('jaw_w') * G(y + 72, 34) * S(12, 40, ax) * hd
    d[:, 0] += x * g('chin_w') * G(y + 103, 17) * fr * S(4, 14, ax) * G(ax, 40)
    d[:, 0] += x * g('wide') * S(-60, 10, y)
    d[:, 0] += x * g('narrow_face') * G(y + 25, 45) * hd
    d[:, 2] += (z + 92) * g('deep') * S(-40, 20, y)
    # lengths: the lower face stretches from the eyes down, the brow from the eyes up
    d[:, 1] += (y + 12) * g('long') * S(-8, -50, y) * (1 - .75 * S(-104, -190, y))
    d[:, 1] += (y - 20) * g('high') * S(18, 70, y)
    # chin and jaw
    c = G(y + 101, 17) * G(x, 30) * S(-55, -12, z)
    d[:, 2] += g('chin_f') * c
    d[:, 1] -= g('chin_y') * S(-84, -104, y) * S(-60, -15, z) * hd
    d[:, 2] -= 2.4 * g('cleft') * G(x, 3.0) * G(y + 100, 9) * S(-20, 0, z)
    d[:, 2] += g('under') * S(-58, -72, y) * hd * S(-75, -20, z) * (1 - .6 * S(-112, -140, y))
    # nose
    n = G(x, 26) * S(-56, -46, y) * S(13, 4, y) * S(-12, 2, z)
    t = S(4, -34, y)
    d[:, 0] += x * g('nose_w') * G(x, 30) * S(-10, -36, y) * S(-56, -48, y) * S(-6, 6, z)
    d[:, 2] += g('nose_h') * n * t * G(x, 17)
    d[:, 1] -= g('nose_l') * n * t
    d[:, 2] += g('hump') * G(x, 9.5) * G(y + 12, 11) * S(-4, 4, z)
    d[:, 2] += g('root') * G(x, 11) * G(y - 4, 12) * S(-8, 2, z)
    d[:, 1] += g('tip') * G(x, 15) * G(y + 38, 13) * S(10, 24, z)
    d[:, 0] += g('broken') * G(x, 18) * G(y + 16, 16) * S(-2, 8, z)
    d[:, 2] -= .9 * abs(g('broken')) * G(x - 2, 8) * G(y + 4, 9) * S(-2, 6, z)
    # mouth
    m = G(y + 68, 17) * S(-28, -2, z)
    d[:, 0] += x * g('mouth_w') * m * G(ax, 44)
    d[:, 1] += (y + 68.2) * g('lips') * G(y + 68, 9.5) * S(-14, 2, z) * G(ax, 26)
    d[:, 2] += g('lips') * 4.0 * G(y + 68, 10) * S(-14, 2, z) * G(ax, 22)
    d[:, 1] += g('smile') * G(ax - 27, 11) * G(y + 68, 13) * fr
    # cheeks
    o = np.stack([sg * .72, np.zeros_like(x), np.full_like(x, .69)], 1)
    q2 = np.stack([ax, y, z], 1)
    d += o * (g('bones') * np.exp(-(((q2 - (50, -25, -22)) / (20, 13, 22)) ** 2).sum(1)))[:, None]
    d += o * (g('fat') * np.exp(-(((q2 - (40, -56, -20)) / (24, 27, 27)) ** 2).sum(1)) * (1 - .8 * G(ax, 24)))[:, None]
    d[:, 1] -= g('jowl') * np.exp(-(((q2 - (41, -84, -30)) / (17, 16, 26)) ** 2).sum(1))
    d += o * (.5 * g('jowl') * np.exp(-(((q2 - (42, -86, -32)) / (15, 14, 24)) ** 2).sum(1)))[:, None]
    # brow
    b = G(y - 18 - 3 * G(ax - 30, 18), 9) * S(-32, -8, z) * S(60, 46, ax)
    d[:, 2] += g('brow') * b
    d[:, 1] += g('brow_y') * G(y - 17, 11) * S(-32, -10, z)
    d[:, 2] += g('fore') * G(y - 55, 26) * S(-40, -5, z)
    d[:, 1] += g('tilt') * (ax - 30) / 20 * G(y - 4, 15) * S(-34, -10, z) * S(62, 45, ax)
    # the flesh round the eyes: never crossing the ball itself
    r = np.sqrt((ax - 31) ** 2 + y ** 2 + (z + 13) ** 2)
    keep = S(13.6, 19, r)
    # what the years do
    a = g('age')
    if a:
        qm = mirror(q)
        d[:, 2] -= 2.0 * a * np.exp(-(dist_path(qm, FOLD) / 3.4) ** 2)
        d += o * (1.6 * a * np.exp(-(((q2 - (31, -47, 3)) / (9, 12, 12)) ** 2).sum(1)))[:, None]
        d[:, 2] -= 1.5 * a * np.exp(-(dist_path(qm, BAG) / 3.0) ** 2)
        d[:, 2] -= 1.0 * a * np.exp(-(dist_path(qm, FROWN) / 2.2) ** 2)
        d[:, 1] -= 2.2 * a * np.exp(-(((q2 - (47, 10, -12)) / (15, 11, 15)) ** 2).sum(1))
        d[:, 1] -= 4.5 * a * np.exp(-(((q2 - (41, -84, -30)) / (18, 17, 26)) ** 2).sum(1))
        d -= o * (3.6 * a * np.exp(-(((q2 - (48, -50, -30)) / (15, 17, 20)) ** 2).sum(1)))[:, None]
        d -= o * (2.6 * a * np.exp(-(((q2 - (62, 14, -45)) / (13, 20, 22)) ** 2).sum(1)))[:, None]
        d[:, 1] += (y + 68.2) * -.28 * a * G(y + 68, 9.5) * S(-14, 2, z) * G(ax, 26)
    if g('fem'):
        k = g('fem')
        d[:, 2] -= 5.6 * k * b
        d[:, 0] -= x * .20 * k * G(x, 13) * S(-34, -24, y) * S(10, 0, y) * S(-6, 4, z)
        d[:, 1] += 2.2 * k * G(y - 17, 9) * S(-32, -10, z)
        d[:, 2] += 1.5 * k * G(y - 50, 24) * S(-40, -5, z)
        d[:, 0] -= x * .145 * k * G(y + 76, 34) * S(12, 40, ax) * hd
        d[:, 0] -= x * .16 * k * G(y + 103, 17) * fr * G(ax, 40)
        d[:, 1] += 5.0 * k * S(-84, -104, y) * S(-60, -15, z) * hd
        d[:, 0] -= x * .15 * k * G(x, 30) * S(-10, -36, y) * S(-56, -48, y) * S(-6, 6, z)
        d[:, 2] -= 3.4 * k * n * t * G(x, 17)
        d[:, 1] += 3.0 * k * n * t
        d[:, 1] += (y + 68.2) * .10 * k * G(y + 68, 9.5) * S(-14, 2, z) * G(ax, 26)
        d[:, 0] -= x * .06 * k * m * G(ax, 44)
        d[:, 2] += 1.3 * k * np.exp(-(dist_path(mirror(q), FOLD) / 5.5) ** 2)
        d += o * (1.8 * k * np.exp(-(((q2 - (60, 10, -45)) / (14, 24, 24)) ** 2).sum(1)))[:, None]
        d += o * (4.4 * k * np.exp(-(((q2 - (42, -50, -22)) / (24, 22, 27)) ** 2).sum(1)) * (1 - .8 * G(ax, 24)))[:, None]
    return q + d * keep[:, None]


FACES = [
    # name, woman?, how they differ from the first man
    ('kouros', 0, dict(jaw_w=-.03, brow=-1.2, root=1.8, nose_h=1.0, lips=.14, chin_f=1.5, fat=1.4)),
    ('hawk', 0, dict(hump=3.4, nose_h=3.6, nose_l=3.2, tip=-2.0, bones=2.8, fat=-3.4, jaw_w=-.05, brow=1.4, long=.04, narrow_face=-.03, age=.25)),
    ('bull', 0, dict(jaw_w=.13, chin_w=.22, nose_w=.26, nose_h=-1.6, broken=2.4, brow=2.6, brow_y=-1.6, fat=2.0, long=-.04, wide=.04, age=.2)),
    ('gaunt', 0, dict(long=.09, fat=-5.6, bones=2.2, jaw_w=-.07, narrow_face=-.05, chin_y=2.5, nose_l=2.6, nose_w=-.08, age=.45)),
    ('fox', 0, dict(jaw_w=-.12, chin_w=-.16, bones=2.6, nose_w=-.14, tip=1.6, tilt=1.4, brow=-.8, narrow_face=-.04, mouth_w=.07, smile=1.2)),
    ('boar', 0, dict(fat=5.4, jowl=3.0, nose_w=.32, nose_h=-1.0, tip=1.4, jaw_w=.10, long=-.05, lips=.12, brow=1.0, wide=.02, age=.3)),
    ('lion', 0, dict(root=3.4, nose_h=2.2, nose_w=.06, chin_f=3.4, chin_w=.10, cleft=1.0, bones=2.2, jaw_w=.05, brow=1.2, fat=-1.4)),
    ('nubian', 0, dict(nose_w=.42, nose_h=-3.2, root=-2.6, lips=.50, bones=2.2, jaw_w=-.03, brow=-1.4, fore=2.4, chin_f=-1.0, mouth_w=.06)),
    ('mariner', 0, dict(hump=1.8, tip=-2.4, nose_l=2.2, broken=-1.6, fat=-1.8, brow=1.8, brow_y=-1.2, smile=-1.6, tilt=-1.4, jaw_w=.03, age=.65)),
    ('shepherd', 0, dict(long=-.05, fat=3.0, nose_l=-3.4, tip=2.2, nose_w=.08, jaw_w=-.03, wide=.03, brow=-1.4, chin_y=-2.4, smile=1.0)),
    ('elder', 0, dict(age=1.05, hump=1.8, nose_l=3.0, tip=-1.8, fat=-2.6, bones=1.4, brow=.8, brow_y=-1.4, lips=-.12, smile=-1.0)),
    ('kore', 1, dict(root=1.6, lips=.16)),
    ('amazon', 1, dict(bones=2.8, jaw_w=.055, chin_f=1.4, brow=1.0, hump=.9, nose_h=1.0, fat=-1.8)),
    ('weaver', 1, dict(fat=3.0, long=-.03, nose_w=.10, jowl=1.2, age=.38, tip=.8, mouth_w=.04)),
]


def side(q):
    """+1 below the line where the lips meet, -1 above it, by depth into the mouth"""
    from head import curve_mouth
    y, _ = curve_mouth(np.clip(q[:, 0], -26, 26))
    return np.where(q[:, 1] < y, 1., -1.)


def jaw(q, deg, teeth=False):
    """the lower jaw swinging on its hinge in front of the ear"""
    from head import curve_mouth
    ax = np.abs(q[:, 0])
    y0, _ = curve_mouth(np.clip(q[:, 0], -26, 26))
    if teeth:
        w = np.ones(len(q))
    else:
        # the seam runs from the corner of the mouth to the hinge, hard between the lips, soft across the cheek
        back = np.clip((-6 - q[:, 2]) / 66, 0, 1)
        line = y0 * (1 - back) + -20 * back
        soft = .02 + 20 * S(23, 40, ax) * S(8, -30, q[:, 2]) + 16 * back
        w = S(soft * .9, -soft * 1.1, q[:, 1] - line) * S(-140, -98, q[:, 1]) * S(-100, -52, q[:, 2])
        inner = (ax < 25) & (q[:, 2] < 6)
        w = np.where(inner & (q[:, 1] < y0), np.maximum(w, S(-130, -100, q[:, 1])), w)
    a = np.radians(deg)
    c = np.array([-14, -80])
    dy, dz = q[:, 1] - c[0], q[:, 2] - c[1]
    ny = c[0] + dy * np.cos(a) - dz * np.sin(a)
    nz = c[1] + dy * np.sin(a) + dz * np.cos(a)
    d = np.zeros_like(q)
    d[:, 1], d[:, 2] = (ny - q[:, 1]) * w, (nz - q[:, 2]) * w - 1.0 * w * deg / 20
    return d


def blink(q, k):
    """draws the lids over the ball: k = 1 shuts the eye"""
    from head import EYE, EYE_R
    d = np.zeros_like(q)
    for s in (1, -1):
        c = EYE * (s, 1, 1)
        v = q - c
        r = np.linalg.norm(v, axis=1)
        on = S(EYE_R + 7.5, EYE_R + 2.6, r) * S(-2, 3, v[:, 2])
        el = np.degrees(np.arctan2(v[:, 1], v[:, 2]))
        th = np.arctan2(v[:, 0] * s, v[:, 2]) * 1.015
        u = np.clip((th + 1.24) / 2.43, 0, 1)
        from sdf import LL, LU
        top, low = np.degrees(np.interp(u * 27, np.arange(28), LU) / 1.32), np.degrees(np.interp(u * 27, np.arange(28), LL) / 1.32)
        meet = low + (top - low) * .16
        w = np.where(el > (top + low) / 2, S(34, 4, el - top) * (meet - top), S(-24, -3, el - low) * (meet - low)) * on * S(1.35, 1.18, np.abs(th + .025))
        a = np.radians(w * k)
        ny, nz = v[:, 1] * np.cos(a) + v[:, 2] * np.sin(a), -v[:, 1] * np.sin(a) + v[:, 2] * np.cos(a)
        d[:, 1] += ny - v[:, 1]
        d[:, 2] += nz - v[:, 2]
    return d


def look_(q, **f):
    """passing movements of the face"""
    g = lambda k: f.get(k, 0.)
    ax, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]
    sg = np.sign(q[:, 0])
    q2 = np.stack([ax, y, z], 1)
    d = np.zeros_like(q)
    b = G(y - 18, 12) * S(-34, -10, z) * S(62, 44, ax)
    d[:, 1] -= g('frown') * (5.0 * b * G(ax - 14, 20) + 1.5 * b)
    d[:, 0] -= sg * g('frown') * 3.0 * b * G(ax - 15, 12)
    d[:, 2] += g('frown') * 1.8 * b * G(ax - 12, 10)
    d[:, 1] += g('plead') * 6.0 * G(y - 20, 14) * G(ax - 8, 14) * S(-34, -10, z)
    d[:, 1] += g('sneer') * 4.0 * np.exp(-(((q2 - (15, -40, 10)) / (10, 13, 14)) ** 2).sum(1))
    d[:, 1] += g('sneer') * 2.0 * np.exp(-(((q2 - (30, -30, 0)) / (16, 13, 18)) ** 2).sum(1))
    d[:, 2] += g('sneer') * 1.6 * np.exp(-(((q2 - (28, -34, 0)) / (13, 9, 14)) ** 2).sum(1))
    up = (side(q) < 0) * G(ax, 26) * S(-38, -52, y) * S(-12, 0, z)
    lo = (side(q) > 0) * G(ax, 26) * S(-100, -84, y) * S(-12, 0, z)
    d[:, 1] += g('upper') * 4.6 * up
    d[:, 1] -= g('lower') * 4.6 * lo
    c = np.exp(-(((q2 - (27, -69, -3)) / (12, 13, 15)) ** 2).sum(1))
    d[:, 0] += sg * g('wide') * 6.0 * c
    d[:, 2] -= g('wide') * 3.0 * c
    d[:, 1] -= g('down') * 4.5 * c
    d[:, 1] += g('squint') * 2.4 * np.exp(-(((q2 - (34, -15, -4)) / (17, 7, 13)) ** 2).sum(1))
    r = np.sqrt((ax - 31) ** 2 + y ** 2 + (z + 13) ** 2)
    return d * S(13.4, 18, r)[:, None]


def expression(q, name, inner=None):
    """inner: 'low' for what rides on the jaw, 'up' for what stays with the skull"""
    J, B, F = dict(shout=(20, .12, dict(frown=1., sneer=.9, upper=.8, lower=.7, wide=.35, squint=.5)),
                   pain=(9, .55, dict(frown=.8, plead=.5, sneer=1.1, upper=.9, lower=.9, wide=1.0, squint=1.0)),
                   dead=(9, .62, dict(down=.35)))[name]
    if inner:
        return jaw(q, J, True) if inner == 'low' else np.zeros_like(q)
    d = look_(q, **F)
    d = d + jaw(q, J)
    return d + blink(q, B)
