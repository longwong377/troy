"""python tools/human/make.py : sculpts every body, face and expression the game uses and writes them to tools/.cache/human.npz,
which tools/build_body.py then cuts, weighs and packs. Nothing here is taken from anywhere: it is all in head.py, body.py and faces.py."""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import meshoptimizer as mo  # noqa: E402
import numpy as np  # noqa: E402
import scipy.sparse as sp  # noqa: E402
from skimage.measure import marching_cubes  # noqa: E402

from body import BUILD, FIGURES, MAN, body, parts  # noqa: E402
from faces import FACES, S, expression, warp  # noqa: E402
from head import EYE, EYE_R, MM, curve_mouth, head  # noqa: E402
from sdf import Clay, at, field, grad  # noqa: E402

OUT = os.path.join(HERE, '..', '.cache', 'human.npz')
T0 = time.time()
say = lambda *a: print(f'{time.time() - T0:6.1f}', *a, flush=True)
import ctypes  # noqa: E402
_pu, _pf, _sz = ctypes.POINTER(ctypes.c_uint), ctypes.POINTER(ctypes.c_float), ctypes.c_size_t
_fn = sys.modules['meshoptimizer.simplifier'].lib.meshopt_simplifyWithAttributes
_fn.argtypes = [_pu, _pu, _sz, _pf, _sz, _sz, _pf, _sz, _pf, _sz, ctypes.POINTER(ctypes.c_ubyte), _sz, ctypes.c_float, ctypes.c_uint, _pf]
_fn.restype = _sz


def surface(R, lo, hi, h, B=160):
    """the skin at full detail, brick by brick, welded"""
    lo = np.floor(np.asarray(lo) / (8 * h)) * 8 * h
    n = np.ceil((np.asarray(hi) - lo) / h / B).astype(int)
    V, F, k = [], [], 0
    for i in range(n[0]):
        for j in range(n[1]):
            for q in range(n[2]):
                o = np.array([i, j, q]) * B
                a = lo + o * h
                e = a + B * h
                if not np.any((R[:, 21:24] < e).all(1) & (R[:, 24:27] > a).all(1)):
                    continue
                f = field(R, a, h, B + 1, B + 1, B + 1)
                if f.min() > 0 or f.max() < 0:
                    continue
                v, t, _, _ = marching_cubes(f, 0.)
                V.append(v.astype(float) + o)
                F.append(t + k)
                k += len(v)
    V, F = np.concatenate(V), np.concatenate(F)
    _, first, inv = np.unique(np.round(V * 512).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    F = inv.reshape(-1)[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return lo + V[first] * h, F


def largest(F, n):
    from scipy.sparse.csgraph import connected_components
    A = sp.coo_matrix((np.ones(len(F) * 2), (np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]]))), (n, n))
    _, l = connected_components(A, False)
    c = np.bincount(l[F[:, 0]])
    return F[l[F[:, 0]] == c.argmax()]


def compact(V, F):
    u, i = np.unique(F, return_inverse=True)
    return V[u], i.reshape(-1, 3)


def tri_normals(V, F):
    n = np.zeros_like(V)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3):
        np.add.at(n, F[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-15)


def simplify(V, N, F, tris, w=.4, err=.02, lock=True):
    idx = F.reshape(-1).astype(np.uint32)
    dst = np.zeros_like(idx)
    # the C code walks every vertex it is given, so hand it only the ones in use
    u, i = np.unique(idx, return_inverse=True)
    n = mo.simplify_with_attributes(dst, i.astype(np.uint32), V[u].astype(np.float32), N[u].astype(np.float32), np.array([w] * 3, np.float32),
                                    target_index_count=int(tris) * 3, target_error=err, options=mo.SIMPLIFY_LOCK_BORDER if lock else 0)
    return u[dst[:n]].reshape(-1, 3)


# --------------------------------------------------------------------------------------------
c, info = body(MAN)
R = c.pack()
TAG = np.array(c.tags)
O = info['eye']
mm = lambda v: (v - O) * 1000                       # to head millimetres, on the first man
say(len(R), 'forms')
hv, hf = surface(R, (-.76, -.01, -.24), (.76, 1.82, .43), float(os.environ.get('MM', 1.0)) * 1e-3)
hf = largest(hf, len(hv))
hv, hf = compact(hv, hf)
hn = tri_normals(hv, hf)
say('full detail', len(hv), 'verts', len(hf), 'tris')

m = mm(hv)
W1 = info['hand1']['wrist']
reg = np.full(len(hv), 3)                                                                                # the rest of him
reg[m[:, 1] > -128] = 1
reg[(m[:, 1] > -112) & (m[:, 2] > -34) & (m[:, 1] < 34)] = 0                                             # the face
for s in (1, -1):
    a = hv * (s, 1, 1)
    F_, T_, Q_ = info['hand1']['axes']
    reg[((a - W1) @ F_ > -.006) & (np.linalg.norm(a - W1, axis=1) < .27)] = 2
reg[hv[:, 1] < .085] = 4
ear = (np.abs(m[:, 0]) > 66) & (np.abs(m[:, 1] + 8) < 42) & (np.abs(m[:, 2] + 90) < 34)
reg[ear] = 5
fr = reg[hf].min(1)
WANT = {0: (13000, .55), 1: (5200, .45), 2: (9000, .35), 3: (16000, .32), 4: (4200, .35), 5: (2600, .4)}
out = [simplify(hv, hn, hf[fr == k], t, w) for k, (t, w) in WANT.items()]
F = np.concatenate(out)
say('by parts', [len(q) for q in out])
F = simplify(hv, hn, F, 45000, .5)
V, F = compact(hv, F)
for _ in range(3):
    V = V - grad(R, V) * np.clip(at(R, V), -.002, .002)[:, None]
nV = len(V)
say('game skin', nV, 'verts', len(F), 'tris')

# neighbours, for smoothing things over the skin
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
E = np.concatenate([E, E[:, ::-1]])
A = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (nV, nV)).tocsr()
A.data[:] = 1
L = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A


def smoothed(x, n, k=.5):
    for _ in range(n):
        x = x * (1 - k) + (L @ x) * k
    return x


# --------------------------------------------------------------------------------------------
# Weights: every bit of skin belongs to the part whose forms made it, and is shared out near the joints
# --------------------------------------------------------------------------------------------
BONES = ['pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'head'] + [b + 'L' for b in ('clav', 'uarm', 'uarmRoll', 'farm', 'farmRoll', 'hand')] + [b + 'R' for b in ('clav', 'uarm', 'uarmRoll', 'farm', 'farmRoll', 'hand')] + [
    b + 'L' for b in ('thigh', 'calf', 'foot', 'toe')] + [b + 'R' for b in ('thigh', 'calf', 'foot', 'toe')]
BI = {b: i for i, b in enumerate(BONES)}
nrm = lambda a: np.asarray(a, float) / np.linalg.norm(a)


def joints(J):
    o = {}
    for b in BONES:
        k = b.rstrip('LR') if b not in ('pelvis',) else b
        side = -1 if b.endswith('R') else 1
        o[b] = np.asarray(J[k.replace('Roll', '')], float) * ((side, 1, 1) if b[-1] in 'LR' and b != 'pelvis' else (1, 1, 1))
    return o


JM = joints(MAN)
P = parts(MAN, BUILD)
near = {k: at(r, V) for k, r in P.items()}
W = np.zeros((nV, len(BONES)))
y = V[:, 1]
trunk = np.zeros((nV, 6))
# up the spine. The planes tip forward up the neck, under the chin
h = y - .22 * np.clip(V[:, 2] - .02, 0, 1) * 0 + .26 * (V[:, 2] - .03) * S(1.46, 1.58, y)
steps = [S(1.00, 1.09, h), S(1.075, 1.155, h), S(1.14, 1.24, h), S(1.475, 1.565, h), S(1.575, 1.655, h)]
trunk[:, 0] = 1
for i, t in enumerate(steps):
    trunk[:, i + 1] = t
    trunk[:, i] *= 1 - t
    if i:
        trunk[:, :i] *= (1 - t)[:, None]
trunk /= trunk.sum(1, keepdims=True)
W[:, :6] = trunk
for S_, sg in (('L', 1), ('R', -1)):
    a = V * (sg, 1, 1)
    # shoulder girdle
    k = S(.035, .165, a[:, 0]) * S(1.31, 1.42, y + .25 * (a[:, 0] - .15)) * (1 - S(1.50, 1.56, y)) * .85
    k = np.where(near['trunk'] < 1, k, 0)
    W *= (1 - k)[:, None]
    W[:, BI['clav' + S_]] += k

    def limb(name, chain, blends, W):
        J0 = [JM[b + S_] * (sg, 1, 1) for b in chain]
        own = S(-.016, .016, near['trunk'] - near[name + S_]) * S(.05, .02, near[name + S_])
        lat = nrm(J0[1] - J0[0])
        first = nrm(lat + (np.array([.75, .1, 0]) if name == 'arm' else np.array([.35, -.4, 0])))
        g = S(blends[0][0], blends[0][1], (a - J0[0]) @ first) * own
        g = np.where(a[:, 0] > 0, g, 0)
        part = np.zeros((nV, len(chain)))
        part[:, 0] = 1
        for i in range(1, len(chain)):
            up = nrm(J0[i] - J0[i - 1])
            dn = nrm(J0[i + 1] - J0[i]) if i + 1 < len(chain) else (F_ if name == 'arm' else np.array([0, 0, 1.]))
            t = S(blends[i][0], blends[i][1], (a - J0[i]) @ nrm(up + dn))
            part[:, :i] *= (1 - t)[:, None]
            part[:, i] = t
        W = W * (1 - g)[:, None]
        for i, b in enumerate(chain):
            if b in ('uarm', 'farm'):                       # the turning half of the limb
                nx = J0[i + 1]
                d = nx - J0[i]
                t = np.clip(((a - J0[i]) @ d) / (d @ d), 0, 1)
                t = S(.08, .92, t)
                W[:, BI[b + S_]] += g * part[:, i] * (1 - t)
                W[:, BI[b + 'Roll' + S_]] += g * part[:, i] * t
            else:
                W[:, BI[b + S_]] += g * part[:, i]
        return W

    W = limb('arm', ['uarm', 'farm', 'hand'], [(-.045, .075), (-.032, .032), (-.018, .020)], W)
    W = limb('leg', ['thigh', 'calf', 'foot', 'toe'], [(-.065, .11), (-.050, .050), (-.030, .034), (-.016, .020)], W)
W = smoothed(W, 6)
hm = mm(V)
hard = S(-105, -80, hm[:, 1]) * (np.abs(hm[:, 0]) < 90)                 # a head is all one piece
W = W * (1 - hard)[:, None]
W[:, BI['head']] += hard
W /= W.sum(1, keepdims=True)
say('weights')

# --------------------------------------------------------------------------------------------
# Teeth, tongue and eyes
# --------------------------------------------------------------------------------------------


def row(up):
    c_ = Clay()
    q = MM(c_, O)
    x0 = 0.
    arc = lambda x: -7.5 - (x / 22.) ** 2 * 31 - (0 if up else 1.8)
    wid = (8.6, 6.8, 7.8, 7.0, 6.8, 9.5, 9.0) if up else (5.6, 6.2, 7.2, 7.2, 7.2, 10.2, 9.8)
    sl, last = 0., (0., arc(0.))
    # walk the arch, one tooth at a time
    xs = np.linspace(0, 26, 400)
    zs = arc(xs)
    al = np.concatenate([[0], np.cumsum(np.hypot(np.diff(xs), np.diff(zs)))])
    for i, w in enumerate(wid):
        mid = sl + w / 2
        sl += w
        x, z = np.interp(mid, al, xs), np.interp(mid, al, zs)
        dx = np.interp(mid + 1, al, xs) - np.interp(mid - 1, al, xs)
        dz = np.interp(mid + 1, al, zs) - np.interp(mid - 1, al, zs)
        yaw = np.degrees(np.arctan2(-dz, dx))
        long = (9.6, 8.6, 9.8, 8.0, 7.6, 7, 7)[i] if up else (8.2, 8.4, 9.4, 8.2, 7.6, 7, 7)[i]
        thick = (3.0, 2.8, 3.6, 4, 4.2, 5, 5)[i]
        edge = (-67.6, -67.0, -67.9, -67.0, -66.8, -66.6, -66.4)[i] if up else (-67.4, -67.4, -67.0, -67.4, -67.6, -67.8, -67.8)[i]
        for s in (1, -1):
            cy = edge + long / 2 if up else edge - long / 2
            q.slab((s * x, cy, z), (w / 2 - 1.55, long / 2 - 1.2, max(.5, thick / 2 - 1)), 1.3, .5, (0, s * yaw, 0))
    pts = [(x, (-57.5 if up else -76.5), arc(x) - 1.0) for x in np.linspace(-20, 20, 15)]
    q.path(pts, 3.4, 1.4, n=28)
    return c_.pack()


def small(R_, lo, hi, tris, h=.0007):
    v, f = surface(R_, O + np.array(lo) * 1e-3, O + np.array(hi) * 1e-3, h, 80)
    f = simplify(v, tri_normals(v, f), f, tris, .3, .05, False)
    v, f = compact(v, f)
    v = v - grad(R_, v) * np.clip(at(R_, v), -.001, .001)[:, None]
    return v, f, grad(R_, v)


tongue = Clay()
q = MM(tongue, O)
q.path([(0, -84, -40), (0, -76, -30), (0, -73.5, -20), (0, -74.5, -13)], [11, 11, 9.5, 7], 5, n=8)
q.path([(0, -66, -40), (0, -65.5, -26), (0, -67, -10)], [.6, .6, .5], 4, 1, n=6)
EX = [('upper', *small(row(True), (-30, -84, -52), (30, -48, 2), 900)), ('lower', *small(row(False), (-30, -90, -52), (30, -60, 2), 900)), ('tongue', *small(tongue.pack(), (-20, -100, -56), (20, -58, 0), 260))]
# a ball that looks straight ahead, fine at the front where it is seen, with the window of the eye standing out a little
th = np.concatenate([[0], np.radians([4, 8, 12, 16, 20, 24, 27, 30, 34, 39, 45, 52, 60, 70, 82, 96, 115, 140, 180])])
ph = np.arange(28) / 28 * 2 * np.pi
ev, ef = [], []
for i, a in enumerate(th):
    r = EYE_R + .55 * float(S(np.radians(31), np.radians(8), a))
    for p in ph:
        ev.append((r * np.sin(a) * np.cos(p), r * np.sin(a) * np.sin(p), r * np.cos(a)))
for i in range(len(th) - 1):
    for j in range(28):
        a, b_, c_, d = i * 28 + j, i * 28 + (j + 1) % 28, (i + 1) * 28 + (j + 1) % 28, (i + 1) * 28 + j
        if i:
            ef.append((a, d, b_))
        if i < len(th) - 2:
            ef.append((b_, d, c_))
        elif i:
            pass
ev, ef = np.array(ev), np.array([f if np.dot(np.cross(np.subtract(ev[f[1]], ev[f[0]]), np.subtract(ev[f[2]], ev[f[0]])), ev[f[0]]) > 0 else f[::-1] for f in ef])
for nm, s in (('eyeL', 1), ('eyeR', -1)):
    EX.append((nm, O + (EYE * (s, 1, 1) + ev) * 1e-3, ef, ev / np.linalg.norm(ev, axis=1, keepdims=True)))
say('mouth and eyes', [(e[0], len(e[2])) for e in EX])

# --------------------------------------------------------------------------------------------
# Closing the hand
# --------------------------------------------------------------------------------------------
RELAX = dict(index=(12, 14, 5), middle=(16, 18, 6), ring=(20, 22, 8), pinky=(23, 26, 10), thumb=(6, 10, 8, 0))
CLOSE = dict(index=(60, 78, 36), middle=(65, 80, 38), ring=(69, 80, 40), pinky=(71, 78, 40), thumb=(20, 34, 40, 26))


def rot(axis, deg):
    a, t = nrm(axis), np.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def close(V, N, info, how):
    """bends the fingers toward the palm; returns the skin, its normals and where every joint of every finger went"""
    V, N, tips = V.copy(), N.copy(), {}
    for S_, sg in (('L', 1), ('R', -1)):
        H = info[f'hand{sg}']
        F_, T_, Q_ = H['axes']
        w0, k = H['wrist'], info['p']['hand'] * 1e-3
        ids = np.nonzero(((V - w0) @ F_ > -.002) & (np.linalg.norm(V - w0, axis=1) < .27))[0]
        p = V[ids]
        names = ['index', 'middle', 'ring', 'pinky', 'thumb']
        D = []
        for n in names:
            C = np.array(H[n])
            D.append(np.min([np.linalg.norm(p - a - (b - a) * np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None], axis=1) for a, b in zip(C[:-1], C[1:])], 0))
        D = np.array(D)
        own = D.argmin(0)
        newp, newn = p.copy(), N[ids].copy()
        for i, n in enumerate(names):
            C = [np.array(q) for q in H[n]]
            ang = how[n]
            sel = own == i
            Rk, Tk = np.eye(3), np.zeros(3)
            acc_p, acc_n = np.zeros((sel.sum(), 3)), np.zeros((sel.sum(), 3))
            left = np.ones(sel.sum())
            ws = []
            for j in range(3):
                d = nrm(C[j + 1] - C[j])
                r = .007 * info['p']['hand']
                prev = nrm(C[j] - C[j - 1]) if j else (F_ if n != 'thumb' else nrm(C[1] - w0))
                t = S(-r * (1.4 if j == 0 else .8), r * (1.4 if j == 0 else .8), (p[sel] - C[j]) @ nrm(d + prev))
                ws.append(t)
            tr = [(np.eye(3), np.zeros(3))]
            for j in range(3):
                h_, d = C[j], nrm(C[j + 1] - C[j])
                if n == 'thumb':
                    ax = np.cross(d, -T_ * .75 + Q_ * .65)
                    M = rot(ax, ang[j])
                    if j == 0:
                        M = rot(np.cross(d, Q_), ang[3]) @ M
                else:
                    M = rot(np.cross(d, Q_), ang[j])
                    if j == 0:
                        M = M @ rot(np.cross(F_, T_), {'index': -3, 'middle': 0, 'ring': 3, 'pinky': 7}[n] * min(1, ang[0] / 60))
                Tk = Rk @ (h_ - M @ h_) + Tk
                Rk = Rk @ M
                tr.append((Rk.copy(), Tk.copy()))
                tips[f'{n}{j}{S_}'] = Rk @ h_ + Tk
            tips[f'{n}{S_}'] = Rk @ C[3] + Tk
            share = [1 - ws[0], ws[0] * (1 - ws[1]), ws[0] * ws[1] * (1 - ws[2]), ws[0] * ws[1] * ws[2]]
            for wj, (M, t) in zip(share, tr):
                acc_p += (p[sel] @ M.T + t) * wj[:, None]
                acc_n += (newn[sel] @ M.T) * wj[:, None]
            newp[sel], newn[sel] = acc_p, acc_n / np.linalg.norm(acc_n, axis=1, keepdims=True)
        # a palm folds a little as it closes; ease the borders between one finger's skin and the next
        d = np.zeros_like(V)
        d[ids] = newp - p
        soft = smoothed(d, 2, .4)
        root = np.zeros(nV)
        root[ids] = 1 - S(.10 * info['p']['hand'], .115 * info['p']['hand'], (p - w0) @ F_)
        d = d * (1 - root)[:, None] + soft * root[:, None]
        V = V + d
        N[ids] = newn
    return V, N, tips


# --------------------------------------------------------------------------------------------
# The other bodies: carried over by their bones, then pressed onto their own flesh
# --------------------------------------------------------------------------------------------
n0 = grad(R, V)
# the mouth was modelled a little open, so that the lips are two things; now it shuts
_q = mm(V)
_y, _z = curve_mouth(np.clip(_q[:, 0], -26, 26))
_g = _q[:, 1] - _y
_w = S(29, 24, np.abs(_q[:, 0])) * S(-14, -6, _q[:, 2]) * np.exp(-np.maximum(np.abs(_g) - 1, 0) / 3.2)
V[:, 1] -= np.sign(_g) * np.minimum(.86, np.abs(_g) * .9) * _w * 1e-3
qh = mm(V)                                                               # where every vertex lies on the first head


def jac(f, q, n, e=.02):
    """how a push turns the surface under it"""
    J = np.stack([(f(q + d) - f(q - d)) / (2 * e) for d in np.eye(3) * e], 2)       # d out / d in
    m_ = np.einsum('nij,nj->ni', np.linalg.inv(J).transpose(0, 2, 1), n)
    return m_ / np.linalg.norm(m_, axis=1, keepdims=True)


def carry(name):
    J, over = FIGURES[name]
    p = BUILD | over
    c_, inf = body(J, **over)
    R_ = c_.pack()
    JN = joints(J)
    if name == 'soldier':
        return V.copy(), n0.copy(), inf, JN, 1.0
    p0 = BUILD
    new = np.zeros_like(V)
    fem = p['bust']
    qq = warp(qh, dict(fem=1.0)) if fem else qh
    for b, i in BI.items():
        w = W[:, i:i + 1]
        if w.max() < 1e-4:
            continue
        s = -1 if b.endswith('R') else 1
        k = b[:-1].replace('Roll', '') if b[-1] in 'LR' and b != 'pelvis' else b
        a, a2 = JM[b], JN[b]
        if b == 'head' or b == 'neck':
            x = inf['eye'] + qq * 1e-3 * p['head'] if b == 'head' else a2 + (V - a) * ((JN['head'] - JN['neck'])[1] / (JM['head'] - JM['neck'])[1]) * np.array([p['neck'], 1, 1])
        elif k == 'hand':
            x = a2 + (V - a) * p['hand']
        elif k in ('foot', 'toe'):
            f0, f1 = JM['foot' + b[-1]], JN['foot' + b[-1]]
            x = np.stack([f1[0] + (V[:, 0] - f0[0]) * p['foot'], V[:, 1] * p['foot'], f1[2] + (V[:, 2] - f0[2]) * p['foot']], 1)
        elif k in ('uarm', 'farm', 'thigh', 'calf'):
            nx = dict(uarm='farm', farm='hand', thigh='calf', calf='foot')[k] + b[-1]
            d0, d1 = JM[nx] - JM[k + b[-1]], JN[nx] - JN[k + b[-1]]
            u0, u1 = nrm(d0), nrm(d1)
            ax = np.cross(u0, u1)
            M = rot(ax, np.degrees(np.arcsin(np.linalg.norm(ax)))) if np.linalg.norm(ax) > 1e-6 else np.eye(3)
            r = V - JM[k + b[-1]]
            al = (r @ u0)[:, None]
            x = JN[k + b[-1]] + ((al * u0 * np.linalg.norm(d1) / np.linalg.norm(d0)) + (r - al * u0) * (p['limb'] if k in ('uarm', 'farm') else p['leg'])) @ M.T
        else:
            wx = JN['uarmL'][0] / JM['uarmL'][0] * p['wide'] if k != 'pelvis' else p['hip']
            uy = (JN['clavL'][1] - JN['pelvis'][1]) / (JM['clavL'][1] - JM['pelvis'][1])
            x = a2 + (V - a) * np.array([wx, uy, 1])
        new += w * x
    lay = 1 - S(-138, -112, qh[:, 1]) * (np.abs(qh[:, 0]) < 90)          # the head keeps its own shape; the body is pressed to its flesh
    start = new.copy()
    if os.environ.get('DBG'):
        e = at(R_, new)
        b_ = e > .02
        print(name, 'far', b_.sum(), V[b_].min(0), V[b_].max(0), new[b_].min(0), new[b_].max(0), W[b_].mean(0).round(2))
    for it in range(14):
        d = np.clip(at(R_, new), -.006, .006) * lay
        new = new - grad(R_, new) * d[:, None] * .8
        if it < 10:
            new = start + smoothed(new - start, 4 if fem else 2, .5)
    g = grad(R_, new)
    far = np.abs(at(R_, new)) * lay
    hn_ = jac(lambda q: warp(q, dict(fem=1.0)), qh, n0) if fem else n0
    n = g * lay[:, None] + hn_ * (1 - lay)[:, None]
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    say(' ', name, 'height', round(float(np.ptp(new[:, 1])), 3), 'left off the flesh (mm): mean', round(float(far.mean() * 1e3), 3), 'worst', round(float(far.max() * 1e3), 1))
    return new, n, inf, JN, p['head']


D = dict(F=F, W=W, nskin=nV)
EV, EF, EK, k = [], [], [], nV
for i, (nm, v, f, n) in enumerate(EX):
    EV.append(v)
    EF.append(f + k)
    EK += [i] * len(v)
    D['f_' + nm] = f + k
    k += len(v)
D['extra_kind'] = np.array(EK)
XV, XN = np.concatenate(EV), np.concatenate([e[3] for e in EX])
xq = mm(XV)
JAW = np.isin(np.array(EK), (1, 2))


def extras(inf, k, fem):
    """teeth, tongue and eyes go with the skull"""
    return inf['eye'] + (warp(xq, dict(fem=1.0)) if False else xq) * 1e-3 * k


for name in (os.environ['DBG'].split(',') if 'DBG' in os.environ else FIGURES):
    v, n, inf, JN, hk = carry(name)
    lo = v[:, 1].min()
    v[:, 1] -= 0                                                         # they are all built standing on the ground
    x = extras(inf, hk, False)
    rv, rn, _ = close(v, n, inf, RELAX)
    gv, gn, tips = close(v, n, inf, CLOSE)
    fr = []
    for S_, sg in (('L', 1), ('R', -1)):
        cs = np.array([(tips[f'{f}0{S_}'] * .8 + tips[f'{f}1{S_}'] * .9 + tips[f'{f}2{S_}'] * 1.1 + tips[f'{f}{S_}'] * 1.2) / 4 for f in ('index', 'middle', 'ring', 'pinky')])
        F_, T_, Q_ = inf[f'hand{sg}']['axes']
        ax = nrm(cs[0] - cs[3])
        fr.append(np.concatenate([cs.mean(0), ax, nrm(F_ - ax * (F_ @ ax))]))
    D[f'b_{name}_v'], D[f'b_{name}_n'] = np.concatenate([rv, x]), np.concatenate([rn, XN])
    D[f'b_{name}_g'], D[f'b_{name}_gn'] = np.concatenate([gv, x]), np.concatenate([gn, XN])
    D[f'b_{name}_j'] = np.array([JN[b] for b in BONES])
    D[f'b_{name}_grip'] = np.array(fr)
    D[f'b_{name}_eye'] = np.array([[*(inf['eye'] + EYE * (s, 1, 1) * 1e-3 * hk), EYE_R * 1e-3 * hk] for s in (1, -1)])
say('bodies')

fade = S(-150, -112, qh[:, 1]) * (np.abs(qh[:, 0]) < 95)
for name, fem, f in FACES:
    base = dict(fem=1.0) if fem else {}
    go = lambda q: warp(q, base | f)
    d = (go(qh) - (warp(qh, base) if fem else qh)) * 1e-3 * fade[:, None]
    n = jac(go, qh, n0)
    D[f'f_{name}_d'] = np.concatenate([d, np.zeros_like(XV)])
    n = n * fade[:, None] + n0 * (1 - fade)[:, None]
    D[f'f_{name}_n'] = np.concatenate([n / np.linalg.norm(n, axis=1, keepdims=True), XN])
D['faces'], D['faces_fem'] = np.array([f[0] for f in FACES]), np.array([f[1] for f in FACES])
for e in ('shout', 'pain', 'dead'):
    d = expression(qh, e) * 1e-3 * fade[:, None]
    d = np.where(fade[:, None] > 0, d, 0)
    # let the skin ease from what moves to what does not, except where lips and lids part
    sharp = np.maximum(S(14, 7, np.abs(qh[:, 1] + 68)) * S(33, 27, np.abs(qh[:, 0])) * S(-60, -40, qh[:, 2]), S(24, 19, np.sqrt((np.abs(qh[:, 0]) - 31) ** 2 + qh[:, 1] ** 2 + (qh[:, 2] + 13) ** 2)))[:, None]
    d = d * sharp + smoothed(d, 14) * (1 - sharp)
    x = np.where(JAW[:, None], expression(xq, e, 'low'), 0) * 1e-3
    D[f'e_{e}'] = np.concatenate([d, x])
say('faces')

# --------------------------------------------------------------------------------------------
# What is where on the head
# --------------------------------------------------------------------------------------------
full = lambda a, v=0.: np.concatenate([a, np.full(len(XV), v)])
x, y, z = qh.T
ax = np.abs(x)
ym, zm = curve_mouth(np.clip(x, -26, 26))
a_ = np.clip(ax / 26.5, 0, 1)
top = ym + 7.0 * (1 - a_ ** 1.6) + 1.5 * np.exp(-((a_ - .2) / .15) ** 2) - 1.1 * np.exp(-(a_ / .09) ** 2)
bot = ym - 8.6 * (1 - a_ ** 1.7) - .5
D['lips'] = full(S(top + .8, top - .8, y) * S(bot - 1, bot + 1, y) * (z > zm - 7) * S(27, 25.5, ax))
D['nails'] = full(S(.7e-3, .15e-3, at(R[TAG == 'nail'], V)))
D['mouth'] = full(((ax < 25) & (np.abs(y + 66) < 18) & (z < zm - 4.2) & (z > -46) & (at(R[TAG == 'mouth'], V) < 2.5e-3)) * 1.)
re = np.sqrt((ax - EYE[0]) ** 2 + y ** 2 + (z - EYE[2]) ** 2)
D['lids'] = full(S(EYE_R + 4.6, EYE_R + 2.4, re) * S(-6, 0, z - EYE[2]))
D['q'] = np.concatenate([qh, xq])
D['mouth'] = np.concatenate([D['mouth'][:nV], np.isin(np.array(EK), (0, 1, 2)) * 1.])
np.savez(OUT, **D)
say('wrote', OUT, os.path.getsize(OUT) // 1000, 'kB')
