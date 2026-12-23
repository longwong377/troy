"""Retargets DeepMind's cleaned CMU mocap archive onto the KLEOS skeleton."""
import json
import re
import struct

import h5py
import mujoco
import numpy as np


def qmul(a, b):
    aw, ax, ay, az = np.moveaxis(a, -1, 0)
    bw, bx, by, bz = np.moveaxis(b, -1, 0)
    return np.stack([aw * bw - ax * bx - ay * by - az * bz, aw * bx + ax * bw + ay * bz - az * by,
                     aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw], -1)


def qconj(a):
    return a * np.array([1, -1, -1, -1.0])


def qrot(q, v):
    u, w = q[..., 1:], q[..., :1]
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def qnorm(q):
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def q_axis(axis, ang):
    axis = np.asarray(axis, float)
    axis = axis / np.linalg.norm(axis)
    return np.concatenate([[np.cos(ang / 2)], axis * np.sin(ang / 2)])


def q_from_mat(m):
    q = np.zeros(4)
    mujoco.mju_mat2Quat(q, np.asarray(m, float).reshape(9))
    return q


def basis(primary, secondary):
    """Orthonormal frame with x along primary and y in the plane of secondary."""
    x = primary / np.linalg.norm(primary)
    z = np.cross(x, secondary)
    z /= np.linalg.norm(z)
    return np.stack([x, np.cross(z, x), z], 1)


def slerp(a, b, t):
    d = np.sum(a * b, -1, keepdims=True)
    b = np.where(d < 0, -b, b)
    d = np.clip(np.abs(d), 0, 1)
    th = np.arccos(d)
    s = np.sin(th)
    t = np.asarray(t)
    if t.ndim == a.ndim - 1:
        t = t[..., None]
    wa = np.where(s < 1e-5, 1 - t, np.sin((1 - t) * th) / np.where(s < 1e-5, 1, s))
    wb = np.where(s < 1e-5, t, np.sin(t * th) / np.where(s < 1e-5, 1, s))
    return qnorm(a * wa + b * wb)


class Body:
    """The KLEOS skeleton as written by build_body.py."""

    def __init__(self, path='public/assets/body.bin', which=0):
        raw = open(path, 'rb').read()
        n = struct.unpack('<I', raw[4:8])[0]
        h = json.loads(raw[8:8 + n])
        self.names = [b['name'] for b in h['bones']]
        self.parent = [b['parent'] for b in h['bones']]
        self.idx = {n: i for i, n in enumerate(self.names)}
        b = h['bodies'][which]
        self.joints = np.array(b['joints'])
        self.grips = np.array(b['grips'])

    def fk(self, local, root):
        """local: (T, B, 4) wxyz, root: (T, 3) -> global rotations and joint positions"""
        T = local.shape[0]
        G = np.zeros((T, len(self.names), 4))
        P = np.zeros((T, len(self.names), 3))
        for i, p in enumerate(self.parent):
            if p < 0:
                G[:, i] = local[:, i]
                P[:, i] = root
            else:
                G[:, i] = qmul(G[:, p], local[:, i])
                P[:, i] = P[:, p] + qrot(G[:, p], np.broadcast_to(self.joints[i] - self.joints[p], (T, 3)))
        return G, P


MAP = {'pelvis': 'root', 'spine1': 'lowerback', 'spine2': 'upperback', 'spine3': 'thorax', 'neck': 'lowerneck', 'head': 'head'}
for s, S in (('l', 'L'), ('r', 'R')):
    MAP |= {f'clav{S}': f'{s}clavicle', f'uarm{S}': f'{s}humerus', f'farm{S}': f'{s}radius', f'hand{S}': f'{s}hand',
            f'thigh{S}': f'{s}femur', f'calf{S}': f'{s}tibia', f'foot{S}': f'{s}foot', f'toe{S}': f'{s}toes'}
C = q_axis([1, 0, 0], -np.pi / 2)


class CMU:
    def __init__(self, h5, xml, body):
        self.f = h5py.File(h5, 'r')
        self.body = body
        txt = open(xml).read()
        txt = re.sub(r'<(mesh|texture|skin)[^>]*/>', '', txt)
        m = mujoco.MjModel.from_xml_string(txt)
        d = mujoco.MjData(m)
        d.qpos[:] = 0
        if m.nq > m.nv:
            d.qpos[3] = 1
        mujoco.mj_kinematics(m, d)
        self.m, self.d = m, d
        names = [m.body(i).name.split('/')[-1] for i in range(m.nbody)]
        self.names = names[1:]
        r = names.index('root')
        rq, rp = d.xquat[r].copy(), d.xpos[r].copy()
        self.Q0 = {n: qmul(qconj(rq), d.xquat[i]) for i, n in enumerate(names)}
        self.X0 = {n: qrot(qconj(rq), d.xpos[i] - rp) for i, n in enumerate(names)}
        self.A = {}
        J = body.joints
        I = body.idx
        X = self.X0
        for ours, theirs in MAP.items():
            self.A[ours] = np.array([1.0, 0, 0, 0])
        for s, S, sg in (('l', 'L', 1), ('r', 'R', -1)):
            g = body.grips[0 if S == 'L' else 1]
            thumb_o, fwd_o = g[3:6], g[6:9]
            thumb_c = X[f'{s}thumb'] - X[f'{s}hand']
            arm_c = X[f'{s}hand'] - X[f'{s}humerus']
            up_o, lo_o = J[I[f'farm{S}']] - J[I[f'uarm{S}']], J[I[f'hand{S}']] - J[I[f'farm{S}']]
            up_c, lo_c = X[f'{s}radius'] - X[f'{s}humerus'], X[f'{s}hand'] - X[f'{s}radius']
            # hinge axis of the elbow: from the slight natural bend of the sculpted arm, and the model's own hinge
            hinge_o = np.cross(up_o, lo_o)
            hinge_o /= np.linalg.norm(hinge_o)
            hinge_c = qrot(self.Q0[f'{s}radius'], np.array([1.0, 0, 0]))
            jid = [i for i in range(m.njnt) if m.joint(i).name.split('/')[-1] == f'{s}radiusrx'][0]
            hinge_c = qrot(self.Q0[f'{s}radius'], m.jnt_axis[jid])
            lo, hi = m.jnt_range[jid]
            hinge_c = hinge_c * (1 if abs(hi) > abs(lo) else -1)
            for b, do, dc in ((f'uarm{S}', up_o, up_c), (f'farm{S}', lo_o, lo_c)):
                self.A[b] = q_from_mat(basis(dc, hinge_c) @ basis(do, hinge_o).T)
            perp = thumb_c - arm_c * (thumb_c @ arm_c) / (arm_c @ arm_c)
            self.A[f'hand{S}'] = q_from_mat(basis(arm_c, perp) @ basis(fwd_o, thumb_o).T)
            to = J[I[f'calf{S}']] - J[I[f'thigh{S}']]
            tc = X[f'{s}tibia'] - X[f'{s}femur']
            co, cc = J[I[f'foot{S}']] - J[I[f'calf{S}']], X[f'{s}foot'] - X[f'{s}tibia']
            fw = np.array([0, 0, 1.0])
            self.A[f'thigh{S}'] = q_from_mat(basis(tc, fw) @ basis(to, fw).T)
            self.A[f'calf{S}'] = q_from_mat(basis(cc, fw) @ basis(co, fw).T)
        leg_o = np.linalg.norm(J[I['calfL']] - J[I['thighL']]) + np.linalg.norm(J[I['footL']] - J[I['calfL']]) + J[I['footL']][1]
        leg_c = np.linalg.norm(X['ltibia'] - X['lfemur']) + np.linalg.norm(X['lfoot'] - X['ltibia']) + 0.09
        self.legs = leg_o / leg_c

    def load(self, clip):
        w = self.f[f'CMU_{clip}/walkers/walker_0']
        T = w['position'].shape[1]
        # The archive's own leg frames use another convention than the published model, so pose the model from joint angles.
        jt = w['joints'][()].T
        rq, rp = qnorm(w['quaternion'][()].T), w['position'][()].T
        Q = np.zeros((T, len(self.names), 4))
        rr = self.names.index('root') + 1
        for t in range(T):
            self.d.qpos[:] = jt[t]
            mujoco.mj_kinematics(self.m, self.d)
            fix = qmul(rq[t], qconj(self.d.xquat[rr]))
            Q[t] = qmul(np.broadcast_to(fix, (len(self.names), 4)), self.d.xquat[1:])
        P = rp[:, None, :]
        ni = {n: i for i, n in enumerate(self.names)}
        B = self.body
        G = np.zeros((T, len(B.names), 4))
        G[..., 0] = 1
        for ours, theirs in MAP.items():
            q = qmul(np.broadcast_to(C, (T, 4)), Q[:, ni[theirs]])
            q = qmul(q, np.broadcast_to(qconj(self.Q0[theirs]), (T, 4)))
            G[:, B.idx[ours]] = qmul(q, np.broadcast_to(self.A[ours], (T, 4)))
        # neck shares the bend between chest and head
        G[:, B.idx['neck']] = slerp(G[:, B.idx['spine3']], G[:, B.idx['head']], np.full(T, 0.45))
        root = qrot(np.broadcast_to(C, (T, 4)), P[:, 0]) * self.legs / 1.0
        for S in 'LR':
            G[:, B.idx[f'uarmRoll{S}']] = G[:, B.idx[f'uarm{S}']]
            G[:, B.idx[f'farmRoll{S}']] = G[:, B.idx[f'farm{S}']]
        L = np.zeros_like(G)
        for i, p in enumerate(B.parent):
            L[:, i] = G[:, i] if p < 0 else qmul(qconj(G[:, p]), G[:, i])
        L = qnorm(L)
        for t in range(1, T):
            flip = np.sum(L[t] * L[t - 1], -1) < 0
            L[t][flip] *= -1
        # drop the lowest foot to the floor
        _, X = B.fk(L, root)
        feet = X[:, [B.idx[n] for n in ('toeL', 'toeR', 'footL', 'footR')], 1] - np.array([B.joints[B.idx[n]][1] for n in ('toeL', 'toeR', 'footL', 'footR')])
        root = root.copy()
        root[:, 1] -= np.percentile(feet.min(1), 8)
        return L, root


def sheet(body, clips, path, cols=12, view=0.6, size=150):
    """clips: list of (title, local, root). Draws evenly spaced poses, front-left three quarter view."""
    from PIL import Image, ImageDraw
    img = Image.new('RGB', (cols * size, len(clips) * (size + 14)), (22, 20, 18))
    dr = ImageDraw.Draw(img)
    colr = lambda n: (240, 150, 80) if n.endswith('L') else (110, 170, 240) if n.endswith('R') else (235, 230, 215)
    for r, (title, L, root) in enumerate(clips):
        G, P = body.fk(L, root)
        T = len(L)
        ids = np.linspace(0, T - 1, cols).astype(int)
        y0 = r * (size + 14)
        dr.text((4, y0), f'{title}  frames {T}', fill=(200, 180, 140))
        for c, t in enumerate(ids):
            p = P[t] - np.array([P[t, 0, 0], 0, P[t, 0, 2]])
            extra = []
            for h, k in (('handL', 0), ('handR', 1)):
                g = body.grips[k]
                extra.append((p[body.idx[h]], p[body.idx[h]] + qrot(G[t, body.idx[h]], g[6:9]) * 0.16, h))
                extra.append((p[body.idx[h]] + qrot(G[t, body.idx[h]], g[6:9]) * 0.08, p[body.idx[h]] + qrot(G[t, body.idx[h]], g[6:9]) * 0.08 + qrot(G[t, body.idx[h]], g[3:6]) * 0.09, h))
            for h in ('toeL', 'toeR'):
                extra.append((p[body.idx[h]], p[body.idx[h]] + qrot(G[t, body.idx[h]], np.array([0, 0, 0.09])), h))
            extra.append((p[body.idx['head']], p[body.idx['head']] + qrot(G[t, body.idx['head']], np.array([0, 0.2, 0.0])), 'head'))
            extra.append((p[body.idx['head']] + qrot(G[t, body.idx['head']], np.array([0, 0.1, 0.0])), p[body.idx['head']] + qrot(G[t, body.idx['head']], np.array([0, 0.1, 0.16])), 'head'))
            seg = [(p[i], p[j], body.names[i]) for i, j in enumerate(body.parent) if j >= 0] + extra
            ca, sa = np.cos(view), np.sin(view)

            def pr(q):
                x = q[0] * ca - q[2] * sa
                z = q[0] * sa + q[2] * ca
                s = size / 2.15
                return (c * size + size / 2 + x * s, y0 + 14 + size - 10 - q[1] * s + z * s * 0.18)
            dr.line([pr(np.array([-.6, 0, 0])), pr(np.array([.6, 0, 0]))], fill=(60, 55, 50))
            for a, b, n in seg:
                dr.line([pr(a), pr(b)], fill=colr(n), width=3)
    img.save(path)
