#!/usr/bin/env python3
"""
Builds public/assets/motion.bin from the CMU Graphics Lab motion capture database.

    curl -o tools/.cache/mocap/cmu2020.h5 https://storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5
    pip download dm_control --no-deps -d tools/.cache && unzip tools/.cache/dm_control-*.whl -d tools/.cache/dmc
    pip install h5py numpy mujoco pillow
    python3 tools/build_mocap.py

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.
"""
import json
import struct
import sys

import numpy as np

sys.path.insert(0, 'tools')
from mocap_lib import CMU, Body, qconj, qmul, qnorm, qrot, sheet, slerp  # noqa: E402

body = Body()
cmu = CMU('tools/.cache/mocap/cmu2020.h5', 'tools/.cache/dmc/dm_control/locomotion/walkers/assets/humanoid_CMU_V2020.xml', body)
I = body.idx
DT = 0.03
NB = len(body.names)
CYC = 32


def yaw_q(a):
    q = np.zeros(np.shape(a) + (4,))
    q[..., 0], q[..., 2] = np.cos(np.asarray(a) / 2), np.sin(np.asarray(a) / 2)
    return q


def smooth(x, k):
    k = int(k) | 1
    if k < 3 or len(x) < k:
        return x
    w = np.hanning(k + 2)[1:-1]
    w /= w.sum()
    pad = np.pad(x, [(k // 2, k // 2)] + [(0, 0)] * (x.ndim - 1), mode='edge')
    return np.stack([np.convolve(pad[:, i], w, 'valid') for i in range(x.shape[1])], 1) if x.ndim == 2 else np.convolve(pad, w, 'valid')


def facing(L):
    f = qrot(L[:, 0], np.array([0, 0, 1.0]))
    return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))


def localise(L, root, yaw, origin):
    """Remove a heading and origin per frame."""
    q = qconj(yaw_q(yaw))
    L = L.copy()
    L[:, 0] = qmul(q, L[:, 0])
    return L, qrot(q, root - origin)


def continuous(L):
    for t in range(1, len(L)):
        f = np.sum(L[t] * L[t - 1], -1) < 0
        L[t][f] *= -1
    return L


def cycle(name, clip, rng=None, want=None):
    L, root = cmu.load(clip)
    if rng:
        L, root = L[rng[0]:rng[1]], root[rng[0]:rng[1]]
    G, P = body.fk(L, root)
    yaw = facing(L)
    # left foot strikes: where the left ankle is furthest along the travel direction relative to the pelvis
    vel = np.gradient(smooth(root[:, [0, 2]], 9), DT, axis=0)
    d = vel / np.maximum(np.linalg.norm(vel, axis=1, keepdims=True), 1e-6)
    rel = P[:, I['footL']][:, [0, 2]] - P[:, I['footR']][:, [0, 2]]
    s = smooth((rel * d).sum(1), 5)
    if want == 'side':  # cross steps are awkward: use the widest stance
        s = smooth(np.linalg.norm(rel, axis=1), 5)
    # search every pair of frames for the best closed stride
    Ly = L.copy()
    Ly[:, 0] = qmul(qconj(yaw_q(yaw)), Ly[:, 0])
    w = np.ones(NB)
    for k in ('thighL', 'thighR', 'calfL', 'calfR'):
        w[I[k]] = 3
    best = None
    N = len(L)
    for i in range(1, N - 14):
        for j in range(i + 13, min(i + (60 if want is None else 75), N - 1)):
            if s[i:j].max() < 0.5 * s.max() or s[i:j].min() > (0.5 * s.min() if want is None else 1e9):
                continue
            e = 0
            for k in (-1, 0, 1):
                e += np.sum(w * (1 - np.abs(np.sum(Ly[i + k] * Ly[j + k], -1))))
            e += abs(yaw[j] - yaw[i]) * 0.5 + abs(root[i, 1] - root[j, 1]) * 4
            # exactly one stride: the two feet must swap order once each way
            sg = np.sign(s[i:j] - (0 if want is None else s.mean()))
            if np.sum(np.abs(np.diff(sg)) > 0) > (2 if want is None else 4):
                e += 5
            if best is None or e < best[0]:
                best = (e, i, j)
    err, i, j = best
    shift_ref = s[i:j]
    n = j - i
    t = np.linspace(0, n, CYC, endpoint=False)
    # constant velocity frame
    p0, p1 = root[i], root[j]
    dist = np.linalg.norm((p1 - p0)[[0, 2]])
    y0, y1 = yaw[i], yaw[j]
    seg = np.arange(i, j + 1)
    u = (seg - i) / n
    yy = y0 + (y1 - y0) * u
    oo = p0 + (p1 - p0) * u[:, None]
    oo[:, 1] = 0
    Ls, rs = localise(L[seg], root[seg], yy, oo)
    Ls = continuous(Ls)
    # close the loop: spread the mismatch over the whole cycle
    dq = qmul(qconj(Ls[-1]), Ls[0])
    ident = np.zeros_like(dq)
    ident[:, 0] = 1
    dr = rs[0] - rs[-1]
    for k in range(len(seg)):
        Ls[k] = qnorm(qmul(Ls[k], slerp(ident, dq, np.full(NB, u[k]))))
        rs[k] = rs[k] + dr * u[k]
    f = np.floor(t).astype(int)
    a = t - f
    out = np.stack([slerp(Ls[f, b], Ls[np.minimum(f + 1, n), b], a) for b in range(NB)], 1)
    ro = rs[f] * (1 - a[:, None]) + rs[np.minimum(f + 1, n)] * a[:, None]
    ro[:, [0, 2]] -= ro[:, [0, 2]].mean(0) * [1, 1]
    # settle onto the ground
    _, X = body.fk(out, ro)
    lo = min((X[:, I[k], 1] - body.joints[I[k], 1]).min() for k in ('footL', 'footR', 'toeL', 'toeR'))
    ro[:, 1] -= lo
    # phase zero is the left foot strike
    k0 = int(np.argmax(np.interp(t, np.arange(n), shift_ref)))
    out, ro = np.roll(out, -k0, 0), np.roll(ro, -k0, 0)
    dirn = qrot(qconj(yaw_q((y0 + y1) / 2)), p1 - p0)
    con = []
    _, X = body.fk(out, ro)
    for S in 'LR':
        h = np.minimum(X[:, I[f'foot{S}'], 1] - body.joints[I[f'foot{S}'], 1], X[:, I[f'toe{S}'], 1] - body.joints[I[f'toe{S}'], 1])
        con.append((h < 0.028).astype(int).tolist())
    print(f'  {name:12s} {clip} frames {i}..{j} ({n*DT:.2f}s) stride {dist:.2f} m speed {dist/(n*DT):.2f} dir ({dirn[0]:+.2f},{dirn[2]:+.2f}) err {err:.2f}')
    return dict(name=name, kind='cycle', frames=CYC, duration=round(n * DT, 4), stride=round(float(dist), 4),
                dir=[round(float(dirn[0] / dist), 3), round(float(dirn[2] / dist), 3)], contact=con), continuous(out), ro


def shot(name, clip, a, b, fps=30, loop=False, zero_end=False):
    L, root = cmu.load(clip)
    b = min(b, len(L))
    L, root = L[a:b], root[a:b]
    yaw = facing(L)
    ref = -1 if zero_end else 0
    y = yaw[ref]
    o = root[ref].copy()
    o[1] = 0
    Ls, rs = localise(L, root, np.full(len(L), y), np.broadcast_to(o, root.shape))
    Ls = continuous(Ls)
    if loop:  # cross fade the tail into the head
        k = min(24, len(Ls) // 4)
        n = len(Ls) - k
        for q in range(k):
            w = (q + 1) / (k + 1)
            w = w * w * (3 - 2 * w)
            Ls[q] = slerp(Ls[n + q], Ls[q], np.full(NB, w))
            rs[q] = rs[n + q] * (1 - w) + rs[q] * w
        Ls, rs = Ls[:n], rs[:n]
        rs[:, [0, 2]] -= rs[:, [0, 2]].mean(0)
    n = len(Ls)
    dur = n * DT
    m = max(2, int(round(dur * fps)))
    t = np.linspace(0, n if loop else n - 1, m, endpoint=not loop)
    f = np.floor(t).astype(int) % n
    g = (f + 1) % n if loop else np.minimum(f + 1, n - 1)
    al = t - np.floor(t)
    out = np.stack([slerp(Ls[f, k], Ls[g, k], al) for k in range(NB)], 1)
    ro = rs[f] * (1 - al[:, None]) + rs[g] * al[:, None]
    print(f'  {name:12s} {clip} [{a}:{b}] {dur:.2f}s -> {m} frames')
    return dict(name=name, kind='loop' if loop else 'shot', frames=m, duration=round(dur, 4)), continuous(out), ro


print('cycles')
C = [
    cycle('walk', '035_33'), cycle('walk2', '008_01'), cycle('jog', '016_56'), cycle('run', '035_24'), cycle('sprint', '127_07'),
    cycle('back', '069_51', (0, 80)), cycle('strafeA', '069_56', (0, 90), 'side'), cycle('strafeB', '069_59', (0, 90), 'side'),
    cycle('sneak', '139_14', (60, 272)), cycle('limp', '139_04', (0, 150)),
]
print('shots')
S = [
    shot('idle', '077_02', 40, 380, 15, loop=True),
    shot('guardShift', '143_41', 60, 300, 20, loop=True),
    shot('roll', '127_24', 8, 62),
    shot('roll2', '128_11', 6, 62),
    shot('riseBack', '140_08', 60, 175, zero_end=True),
    shot('riseBack2', '140_09', 40, 180, zero_end=True),
    shot('riseFront', '140_01', 50, 165, zero_end=True),
    shot('riseFront2', '140_02', 60, 190, zero_end=True),
    shot('leap', '049_05', 0, 43),
    shot('squat', '118_32', 200, 330),
]
clips = C + S
meta, blobs, off = [], [], 0
for m, L, r in clips:
    q = np.clip(np.round(L * 32767), -32767, 32767).astype(np.int16)  # wxyz
    p = np.round(r / 4 * 32767).astype(np.int16)  # +-4 m
    m['rot'], m['pos'] = off, off + q.nbytes
    pad = (-(q.nbytes + p.nbytes)) % 4
    blobs.append(q.tobytes() + p.tobytes() + b'\0' * pad)
    off += len(blobs[-1])
    meta.append(m)
hj = json.dumps(dict(version=1, bones=body.names, clips=meta, posScale=4 / 32767,
                     credit='Motion data obtained from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217'), separators=(',', ':')).encode()
hj += b' ' * ((-len(hj)) % 4)
with open('public/assets/motion.bin', 'wb') as f:
    f.write(b'KLM1' + struct.pack('<I', len(hj)) + hj)
    for b in blobs:
        f.write(b)
print('total', (8 + len(hj) + off) / 1e6, 'MB')
if len(sys.argv) > 1:
    sheet(body, [(m['name'], L, r) for m, L, r in clips], sys.argv[1], cols=12, size=120)
