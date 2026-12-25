"""A small sculpting kernel: a body is a list of forms (muscles, bones, folds), each pressed into the last with its own softness.

Distances are in metres. Every form knows the box it can touch, so a point only pays for the forms near it.
Coordinates: x to the figure's left, y up, z forward."""
import numpy as np
from numba import njit, prange

# kinds of form
CONE, ELLIP, BOX, SLIT = 0, 1, 2, 3
# ways of pressing it in
ADD, CUT, PAINT = 0, 1, 2


class Clay:
    def __init__(self):
        self.rows, self.tags, self.g = [], [], 0

    def _push(self, kind, op, k, a, b, ra, rb, m=None, tag='', same=False):
        r = np.zeros(32)
        r[0], r[1], r[2] = kind, op, k
        r[3:6], r[6:9], r[9], r[10] = a, b, ra, rb
        r[11:20] = np.eye(3).ravel() if m is None else np.asarray(m).ravel()
        self.g += 0 if same else 1
        r[20] = self.g
        a, b = np.asarray(a, float), np.asarray(b, float)
        if kind == CONE:
            lo, hi = np.minimum(a - ra, b - rb), np.maximum(a + ra, b + rb)
        elif kind == SLIT:
            lo, hi = a - b[0], a + b[0]
        else:
            R = max(b) if kind == ELLIP else np.linalg.norm(b)
            if kind == ELLIP:
                e = np.sqrt(((np.asarray(m if m is not None else np.eye(3)).T * b) ** 2).sum(1))
                lo, hi = a - e, a + e
            else:
                lo, hi = a - R - ra, a + R + ra
        r[21:24], r[24:27] = lo - 1.6 * k - .002, hi + 1.6 * k + .002
        self.rows.append(r)
        self.tags.append(tag)

    def cone(self, a, b, ra, rb, k=.01, op=ADD, tag='', same=False):
        """a limb of round section, thicker at one end than the other"""
        self._push(CONE, op, k, a, b, ra, rb, None, tag, same)

    def egg(self, c, r, k=.01, rot=None, op=ADD, tag='', same=False):
        """an ellipsoid; rot is (rx, ry, rz) in degrees or a matrix whose rows are its axes"""
        self._push(ELLIP, op, k, c, r if np.ndim(r) else (r, r, r), 0, 0, turn(rot), tag, same)

    def slit(self, c, r, k, mirror, op=CUT, tag=''):
        """the opening between two eyelids, cut outward from the middle of a ball of radius r"""
        self._push(SLIT, op, k, c, (r * 1.9, 0, 0), 0, mirror, None, tag)

    def slab(self, c, r, round_=.004, k=.01, rot=None, op=ADD, tag=''):
        self._push(BOX, op, k, c, r, round_, 0, turn(rot), tag)

    def path(self, pts, rad, k=.01, op=ADD, tag='', n=None):
        """a muscle or a fold drawn through several points, with a thickness at each"""
        P, R = np.asarray(pts, float), np.asarray(rad, float) if np.ndim(rad) else np.full(len(pts), rad)
        n = n or max(2, 4 * (len(P) - 1))
        P, R = spline(P, n), spline(R[:, None], n)[:, 0]
        for i in range(len(P) - 1):
            self.cone(P[i], P[i + 1], R[i], R[i + 1], k, op, tag, i > 0)

    def both(self, fn):
        """does the same on the figure's left (s = 1) and right (s = -1)"""
        for s in (1, -1):
            fn(s)

    def pack(self):
        return np.array(self.rows)


def spline(P, n):
    """Catmull-Rom through the points, n segments in all"""
    P = np.asarray(P, float)
    if len(P) < 3:
        t = np.linspace(0, 1, n + 1)[:, None]
        return P[0] * (1 - t) + P[-1] * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for u in np.linspace(0, len(P) - 1, n + 1):
        i = min(int(u), len(P) - 2)
        t = u - i
        a, b, c, d = Q[i:i + 4]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


def turn(rot):
    if rot is None:
        return None
    rot = np.asarray(rot, float)
    if rot.shape == (3, 3):
        return rot
    x, y, z = np.radians(rot)
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).T  # rows are the form's own axes


# edges of the lids about the middle of the eye, in parts of the ball's radius: from the inner corner outward
LX = np.linspace(-1.24, 1.19, 28)
_t = (LX + 1.24) / 2.43
LU = -.147 + .163 * _t + .56 * (np.maximum(_t, 0) ** .72) * (np.maximum(1 - _t, 0) ** .80) * 1.74
LL = -.147 + .163 * _t - .50 * (np.maximum(_t, 0) ** .95) * (np.maximum(1 - _t, 0) ** .72) * 1.62


@njit(fastmath=True, cache=True)
def _form(r, x, y, z):
    kind = int(r[0])
    if kind == 3:
        R = r[6] / 1.9
        dx, dy, dz = (x - r[3]) * r[10], y - r[4], z - r[5]
        l = np.sqrt(dx * dx + dy * dy + dz * dz)
        if dz < .3 * l or l < .5 * R:
            return 1.
        # the opening is drawn on the front of the ball as if seen from ahead
        u, v = np.arctan2(dx, dz) * 1.015, dy / l * 1.32
        t = min(max((u + 1.24) / 2.43 * 27., 0.), 26.999)
        i = int(t)
        t -= i
        a, b = LU[i] * (1 - t) + LU[i + 1] * t, LL[i] * (1 - t) + LL[i + 1] * t
        s = max(v - a, b - v)
        return max(max(s, (abs(u + .025) - 1.205) * 4.) * l * .72, l - 1.36 * R)
    if kind == 0:
        ax, ay, az = x - r[3], y - r[4], z - r[5]
        bx, by, bz = r[6] - r[3], r[7] - r[4], r[8] - r[5]
        l2 = bx * bx + by * by + bz * bz
        rr = r[9] - r[10]
        a2 = l2 - rr * rr
        il2 = 1. / (l2 + 1e-12)
        py = ax * bx + ay * by + az * bz
        pz = py - l2
        qx, qy, qz = ax * l2 - bx * py, ay * l2 - by * py, az * l2 - bz * py
        x2 = qx * qx + qy * qy + qz * qz
        y2, z2 = py * py * l2, pz * pz * l2
        k = np.sign(rr) * rr * rr * x2
        if np.sign(pz) * a2 * z2 > k:
            return np.sqrt(x2 + z2) * il2 - r[10]
        if np.sign(py) * a2 * y2 < k:
            return np.sqrt(x2 + y2) * il2 - r[9]
        return (np.sqrt(max(x2 * a2 * il2, 0.)) + py * rr) * il2 - r[9]
    dx, dy, dz = x - r[3], y - r[4], z - r[5]
    ux = r[11] * dx + r[12] * dy + r[13] * dz
    uy = r[14] * dx + r[15] * dy + r[16] * dz
    uz = r[17] * dx + r[18] * dy + r[19] * dz
    if kind == 1:
        a, b, c = r[6], r[7], r[8]
        k0 = np.sqrt((ux / a) ** 2 + (uy / b) ** 2 + (uz / c) ** 2)
        k1 = np.sqrt((ux / a / a) ** 2 + (uy / b / b) ** 2 + (uz / c / c) ** 2)
        if k1 < 1e-9:
            return -min(a, b, c)
        return k0 * (k0 - 1.) / k1
    qx, qy, qz = abs(ux) - r[6], abs(uy) - r[7], abs(uz) - r[8]
    o = np.sqrt(max(qx, 0.) ** 2 + max(qy, 0.) ** 2 + max(qz, 0.) ** 2)
    return o + min(max(qx, max(qy, qz)), 0.) - r[9]


@njit(fastmath=True, cache=True)
def _at(R, ids, m, x, y, z):
    d = 1.
    grp, gf, gk, gop = -1., 1., 1., 0
    for q in range(m + 1):
        if q < m:
            r = R[ids[q]]
            if x < r[21] or y < r[22] or z < r[23] or x > r[24] or y > r[25] or z > r[26]:
                continue
            w = _form(r, x, y, z)
            if r[20] == grp:
                gf = min(gf, w)
                continue
        if grp < 0:
            if q < m:
                grp, gf, gk, gop = r[20], w, r[2], int(r[1])
            continue
        f, k, op = gf, gk, gop
        if q < m:
            grp, gf, gk, gop = r[20], w, r[2], int(r[1])
        if op == 0:
            h = max(k - abs(d - f), 0.) / k
            d = min(d, f) - h * h * h * k * (1. / 6.)
        elif op == 1:
            h = max(k - abs(-d - f), 0.) / k
            d = max(d, -f) + h * h * h * k * (1. / 6.)
    return d


@njit(parallel=True, fastmath=True, cache=True)
def field(R, lo, h, nx, ny, nz):
    """signed distance on a grid, worked out block by block; blocks far from the skin only get a rough value"""
    B = 8
    out = np.full((nx, ny, nz), np.float32(1.))
    bx, by, bz = (nx + B - 1) // B, (ny + B - 1) // B, (nz + B - 1) // B
    n = R.shape[0]
    for b in prange(bx * by * bz):
        i0, j0, k0 = b // (by * bz) * B, (b // bz) % by * B, b % bz * B
        i1, j1, k1 = min(nx, i0 + B), min(ny, j0 + B), min(nz, k0 + B)
        l0, l1, l2 = lo[0] + i0 * h, lo[1] + j0 * h, lo[2] + k0 * h
        e = B * h
        ids = np.empty(n, np.int64)
        m = 0
        for q in range(n):
            r = R[q]
            if l0 > r[24] or l1 > r[25] or l2 > r[26] or l0 + e < r[21] or l1 + e < r[22] or l2 + e < r[23]:
                continue
            ids[m] = q
            m += 1
        if m == 0:
            continue
        c = _at(R, ids, m, l0 + e / 2, l1 + e / 2, l2 + e / 2)
        if abs(c) > e * 1.4:
            out[i0:i1, j0:j1, k0:k1] = c
            continue
        for i in range(i0, i1):
            for j in range(j0, j1):
                for k in range(k0, k1):
                    out[i, j, k] = _at(R, ids, m, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h)
    return out


@njit(parallel=True, fastmath=True, cache=True)
def _some(R, P, order, start, lo, hi):
    n = R.shape[0]
    out = np.empty(len(P))
    for b in prange(len(start) - 1):
        ids = np.empty(n, np.int64)
        m = 0
        for q in range(n):
            r = R[q]
            if lo[b, 0] > r[24] or lo[b, 1] > r[25] or lo[b, 2] > r[26] or hi[b, 0] < r[21] or hi[b, 1] < r[22] or hi[b, 2] < r[23]:
                continue
            ids[m] = q
            m += 1
        for w in range(start[b], start[b + 1]):
            i = order[w]
            out[i] = _at(R, ids, m, P[i, 0], P[i, 1], P[i, 2])
    return out


def at(R, P, cell=.02):
    """signed distance at any points, taken a small neighbourhood at a time"""
    P = np.ascontiguousarray(P, float)
    q = np.floor((P - P.min(0)) / cell).astype(np.int64)
    key = (q[:, 0] * 4096 + q[:, 1]) * 4096 + q[:, 2]
    order = np.argsort(key, kind='stable')
    k = key[order]
    start = np.concatenate([[0], np.nonzero(np.diff(k))[0] + 1, [len(k)]])
    S = P[order]
    return _some(R, P, order, start, np.minimum.reduceat(S, start[:-1]), np.maximum.reduceat(S, start[:-1]))


def grad(R, P, e=2e-4):
    g = np.empty_like(P)
    for a in range(3):
        d = np.zeros(3)
        d[a] = e
        g[:, a] = at(R, P + d) - at(R, P - d)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)


def skin(R, lo, hi, h):
    """the surface as triangles"""
    from skimage.measure import marching_cubes
    lo = np.asarray(lo, float)
    n = np.ceil((np.asarray(hi) - lo) / h).astype(int) + 1
    F = field(R, lo, h, *[int(q) for q in n])
    v, f, _, _ = marching_cubes(F, 0., spacing=(h, h, h))
    v = v + lo
    for _ in range(2):  # marching cubes cuts corners: settle every vertex onto the true surface
        v -= grad(R, v) * np.clip(at(R, v), -h, h)[:, None]
    return v, f
