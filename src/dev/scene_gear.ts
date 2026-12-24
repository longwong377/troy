import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { BodyGPU, POSE_W } from '../character/bodygpu.ts';
import { Cast, newLook, writeLook, type Look } from '../character/cast.ts';
import { B, fk, NB, Pose, rigidRow, skin, toWorld } from '../character/skeleton.ts';
import { Wardrobe, PIECES } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { qFromBasis, qMul } from '../core/math.ts';

const G = new Float32Array(NB * 4), Pw = new Float32Array(NB * 3), qy = new Float32Array(4), q = new Float32Array(4), q2 = new Float32Array(4);
type RGB = [number, number, number];
const OUTFITS: { body: number; face: number; g: string[]; a: RGB; b: RGB; em: number; hair?: RGB; skin?: RGB; pat?: number; pol?: number }[] = [
  { body: 1, face: 0, g: ['chiton', 'muscleDark', 'pteruges', 'shoulderStrips', 'belt', 'greavesDark', 'bracers', 'sandals', 'corinthianDark', 'crestFull', 'scabbard', 'baldric', 'xiphos', 'aspis'], a: [0.05, 0.045, 0.05], b: [0.02, 0.018, 0.02], em: 11, pat: 0 },
  { body: 0, face: 1, g: ['chiton', 'lino', 'pterugesLino', 'belt', 'greaves', 'sandals', 'open', 'crest', 'dory', 'aspis'], a: [0.62, 0.55, 0.42], b: [0.30, 0.035, 0.02], em: 1, pat: 1 },
  { body: 2, face: 2, g: ['chiton', 'panoply', 'greaves', 'bracersBronze', 'sandals', 'tusk', 'tailLow', 'labrys', 'tower'], a: [0.40, 0.06, 0.03], b: [0.05, 0.03, 0.02], em: 6, pat: 2 },
  { body: 1, face: 3, g: ['chiton', 'scale', 'beltWide', 'greaves', 'bracers', 'sandals', 'openTall', 'crestHigh', 'cloak', 'longsword', 'dipylon'], a: [0.06, 0.12, 0.32], b: [0.60, 0.44, 0.13], em: 7, pat: 3 },
  { body: 0, face: 8, g: ['exomis', 'belt', 'sandals', 'felt', 'quiver', 'bow'], a: [0.35, 0.24, 0.12], b: [0.12, 0.08, 0.05], em: 0, pat: 0 },
  { body: 5, face: 12, g: ['tunicWool', 'leather', 'belt', 'boots', 'phrygian', 'pelt', 'sagaris', 'pelta'], a: [0.32, 0.09, 0.04], b: [0.55, 0.42, 0.20], em: 8, pat: 4 },
  { body: 0, face: 6, g: ['kilt', 'disc', 'belt', 'greavesLeather', 'sandals', 'kegel', 'tail', 'falx'], a: [0.45, 0.36, 0.22], b: [0.25, 0.03, 0.03], em: 0, pat: 3 },
  { body: 4, face: 11, g: ['peplos', 'girdle', 'diadem', 'hairWoman', 'armRing'], a: [0.66, 0.60, 0.50], b: [0.36, 0.05, 0.14], em: 0, pat: 1, hair: [0.10, 0.05, 0.02] },
  { body: 3, face: 10, g: ['robe', 'sash', 'crown', 'beardLong', 'hairLong', 'cloak'], a: [0.30, 0.05, 0.10], b: [0.62, 0.45, 0.14], em: 0, pat: 3, hair: [0.55, 0.52, 0.48] },
  { body: 1, face: 0, g: ['kilt', 'baldricWide', 'belt', 'greavesGold', 'bracersGold', 'sandals', 'hairKouros', 'fillet', 'enchos', 'eight'], a: [0.55, 0.50, 0.42], b: [0.35, 0.03, 0.02], em: 3, pat: 1, hair: [0.30, 0.17, 0.05] },
];

export default async function (lab: Lab, p: URLSearchParams) {
  ground(lab);
  const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]);
  const gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m), cast = new Cast(gpu, lab.view.scene, lab.view.shadows, emblemAtlas());
  let t0 = performance.now(); const ward = new Wardrobe(gpu); console.log('fit', (performance.now() - t0).toFixed(0), 'ms');
  const from = +(p.get('from') || 0), n = +(p.get('n') || 5), lod = +(p.get('lod') || 0), yaw = +(p.get('yaw') || 0), sets = p.has('only') ? [p.get('only')!.split(',')] : null, men: { row: number; look: number; k: Look; g: string[] }[] = [];
  const cost: string[] = [];
  for (let i = 0; i < (sets ? 1 : n); i++) {
    const o = OUTFITS[(from + i) % OUTFITS.length], g = sets ? sets[0] : o.g, row = cast.allocRow(), look = cast.allocLook(), rig = gpu.rigs[o.body];
    for (const x of g) if (!ward.has(x)) { t0 = performance.now(); const gg = ward.get(x); cost.push(`${x} ${(performance.now() - t0).toFixed(0)}ms ${gg.lods.map((l) => l.index!.count / 3).join('/')}`); }
    const k = newLook({ body: o.body, face: o.face, dyeA: o.a, dyeB: o.b, emblem: o.em, pattern: o.pat ?? 1, hidden: ward.hidden(g), seed: (i * 0.271 + 0.1) % 1, skin: o.skin ?? (i % 2 ? [0.40, 0.225, 0.135] : [0.46, 0.27, 0.165]), hair: o.hair ?? [0.03, 0.018, 0.01], beard: o.body >= 3 && o.body !== 3 ? 0 : 0.7, polish: o.pol ?? 0.75, blood: +(p.get('blood') || 0), dirt: +(p.get('dirt') || 0.15) });
    writeLook(cast, look, k);
    const pose = new Pose(); if (p.get('pose') !== 'bind') { const c = clips.idle, f = 10 + i * 9; pose.rot.set(c.rot.subarray(f * NB * 4, (f + 1) * NB * 4)); pose.pos.set(c.pos.subarray(f * 3, f * 3 + 3)); pose.pos[1] *= rig.hipY / gpu.rigs[0].hipY; } else pose.pos.set(rig.joint.subarray(0, 3));
    fk(rig, pose.rot, pose.pos, G, Pw); const x = -(i - (n - 1) / 2) * +(p.get('gap') || 1.25); qy[1] = Math.sin(yaw / 2); qy[3] = Math.cos(yaw / 2); toWorld(G, Pw, sets ? 0 : x, 0, 0, qy, 1);
    const o0 = row * POSE_W * 4; skin(rig, pose.rot, G, Pw, cast.pose, o0);
    // sword hand
    const gr = rig.grip[1], ay: RGB = [gr[3], gr[4], gr[5]], az: RGB = [gr[6], gr[7], gr[8]], ax: RGB = [ay[1] * az[2] - ay[2] * az[1], ay[2] * az[0] - ay[0] * az[2], ay[0] * az[1] - ay[1] * az[0]];
    qFromBasis(q, 0, ...ax, ...ay, ...az); qMul(q2, 0, G, B.handR * 4, q, 0); const M = cast.pose, hb = o0 + B.handR * 12, J = rig.joint, gx = J[B.handR * 3] + gr[0], gyy = J[B.handR * 3 + 1] + gr[1], gz = J[B.handR * 3 + 2] + gr[2];
    const tp = (r: number) => M[hb + r * 4] * gx + M[hb + r * 4 + 1] * gyy + M[hb + r * 4 + 2] * gz + M[hb + r * 4 + 3];
    rigidRow(M, o0 + 78 * 4, q2, 0, tp(0), tp(1), tp(2));
    // shield arm
    const e = [Pw[B.farmL * 3], Pw[B.farmL * 3 + 1], Pw[B.farmL * 3 + 2]], h = [Pw[B.handL * 3], Pw[B.handL * 3 + 1], Pw[B.handL * 3 + 2]], f = [h[0] - e[0], h[1] - e[1], h[2] - e[2]], fl = Math.hypot(...f); f.forEach((_, c) => (f[c] /= fl));
    let nn = [Math.cos(yaw) * 0.8 + Math.sin(yaw) * 0.6, 0, -Math.sin(yaw) * 0.8 + Math.cos(yaw) * 0.6]; const d = nn[0] * f[0] + nn[1] * f[1] + nn[2] * f[2]; nn = nn.map((v, c) => v - f[c] * d); const l = Math.hypot(...nn); nn = nn.map((v) => v / l); const xx = f.map((v) => -v), yy = [nn[1] * xx[2] - nn[2] * xx[1], nn[2] * xx[0] - nn[0] * xx[2], nn[0] * xx[1] - nn[1] * xx[0]];
    qFromBasis(q, 0, xx[0], xx[1], xx[2], yy[0], yy[1], yy[2], nn[0], nn[1], nn[2]); rigidRow(M, o0 + 81 * 4, q, 0, e[0] + f[0] * 0.09 + nn[0] * 0.03, e[1] + f[1] * 0.09 + nn[1] * 0.03, e[2] + f[2] * 0.09 + nn[2] * 0.03);
    M.set([1, 1, 0, 0, 0, 0, 0, 0], o0 + 84 * 4); cast.touchPose(row); men.push({ row, look, k, g });
  }
  console.log(cost.join('\n')); void THREE;
  const K = new THREE.Vector4(0.016, 0.6, 0.3, 0), KB = new THREE.Vector4(0.0, 0.8, 0.4, 0);
  const draw = () => { cast.begin(); for (const s of men) { cast.drawBody(s.row, s.look, Math.min(3, lod)); for (const x of s.g) cast.drawGear(ward.get(x), s.row, s.look, lod); if (lod === 0) { if (!ward.covers(s.g)) cast.drawHair('scalp', ward.shells('scalp', 0), K, s.row, s.look); if (s.k.beard > 0.1) cast.drawHair('beard', ward.shells('beard', 0), KB, s.row, s.look); } } cast.end(); };
  lab.tick.push(draw); draw(); Object.assign(lab, { cast, men, ward }); lab.look(0, 1.25, 6.2, 0, 1.0, 0, 34);
}
