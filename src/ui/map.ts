// The country between the ships and the city, as a potter would scratch it on a plate: glaze for the sea, clay for the land, and every place men speak of.
import type { Game } from '../game/game.ts';
import { clamp, sat } from '../core/math.ts';
import { CAMP_LANES, shoreX } from '../world/camp.ts';
import { CITADEL, FORDS, GATES, RIVER, ROAD, WALL } from '../world/layout.ts';
import { rimR, STREET_PLAN } from '../world/troy_plan.ts';
import { brushLine } from './figures.ts';
import { paint } from './glyph.ts';

type C2 = CanvasRenderingContext2D;
export type Sheet = 'plain' | 'camp' | 'city';
/** Middle of the sheet and how many metres it is across. */
export const SHEETS: Record<Sheet, { name: string; x: number; z: number; w: number }> = { plain: { name: 'The whole plain', x: 112, z: 0, w: 1230 }, camp: { name: 'The Greek camp', x: -300, z: 0, w: 1050 }, city: { name: 'The city', x: 474, z: 0, w: 690 } };
const CLAY = '#c9824f', PALE = '#dda06c', GLAZE = '#1d130d', RED = '#5c1206', WASH = 'rgba(29,19,13,.55)';

/** name, x, z, sheets it is written on (p plain, c camp, t city), side the words go (-1 left, 1 right, 0 below) */
const PLACES: readonly (readonly [string, number, number, string, number])[] = [
  ['Achilles', -345, -310, 'pc', 1], ['Nestor', -340, -226, 'c', -1], ['The healer', -323, -230, 'c', 1], ['The pyres', -272, -212, 'pc', 1], ['Horse lines', -291, -118, 'c', 1], ['Agamemnon', -331, -52, 'pc', 1], ['The forge', -264, 21, 'c', 1], ['Singer', -287, 39, 'c', 1], ['Wrestlers', -336, 101, 'c', 1], ['Dice', -356, 46, 'c', -1], ['Archery range', -303, 239, 'c', 1], ['Shipwrights', -373, 215, 'c', -1], ['Shore altar', -403, 1, 'c', -1], ['Footrace', -431, -112, 'c', -1], ['Unfinished building', -392, 316, 'c', 1], ['Camp gate', -233, 0, 'c', 1],
  ['The ford', -88, 0, 'p', 1], ['Wrecked chariot', -58, 31, '', 1], ['Tomb of Ilos', 40, -138, 'p', 1], ['Shrine of Apollo', 128, 258, 'p', 1], ['Fig tree', 261, -70, 'pt', -1], ['Lone olive', 24, 97, 'p', 1],
  ['Scaean Gate', 304, 0, 'pt', -1], ['Dardanian Gate', 512, 194, 't', 1], ['Thymbra Gate', 631, 85, 't', 1], ['Baker', 346, -14, 't', 1], ['Weavers', 343, 22, 't', 1], ['Armourer', 359, -78, 't', 1], ['Potters', 340, -92, 't', 0], ['Market', 412, 16, 't', 1], ['Fountain', 390, 152, 't', 1], ['Secret passage', 406, 184, 't', -1], ['Stables', 588, 115, 't', -1], ['Allies', 545, 163, 't', 1], ['Helen', 479, 26, 't', 0], ['Hector', 490, -27, 't', 0], ['Priam', 538, 0, 't', 0], ['Athena', 511, 50, 't', 1], ['Great tower', 451, 51, 't', -1],
];

export function drawMap(cv: HTMLCanvasElement, g: Game, sheet: Sheet, W: number, dpr: number) {
  const H = Math.round(W * 0.64), c = cv.getContext('2d')!, S = SHEETS[sheet], k = W / S.w, X = (x: number) => W / 2 + (x - S.x) * k, Z = (z: number) => H / 2 + (z - S.z) * k, key = sheet === 'city' ? 't' : sheet[0], small = W < 620;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.aspectRatio = `${W} / ${H}`; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  land(c, g, W, H, S.x - S.w / 2, S.z - (H / k) / 2, k); const way = (p: readonly (readonly [number, number])[], w: number, col: string, dash: number[] = []) => { c.beginPath(); p.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
  // the river bends as the land has it, broken at the fords
  { const p: [number, number][] = []; for (let i = 0; i + 1 < RIVER.length; i++) for (let t = 0; t < 1; t += 0.08) { const z = RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * t, x = RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * t; p.push([x - 9 * Math.sin(z * 0.021) - 4 * Math.sin(z * 0.057), z]); } way(p, Math.max(5, 15 * k), GLAZE); way(p, 1.2, PALE, [14, 9]); for (const [x, z] of FORDS) { const a = 9 * Math.sin(z * 0.021) + 4 * Math.sin(z * 0.057); way([[x - a - 9, z], [x - a + 9, z]], Math.max(4, 7 * k), PALE); } }
  way(ROAD, Math.max(3, 7 * k), PALE); way(ROAD, 1, WASH, [2, 6]);
  // the camp: ships drawn up on the sand, lanes behind, a bank and a ditch
  if (sheet !== 'city') { for (const l of CAMP_LANES) way(l.pts, Math.max(1, l.w * k * 0.9), 'rgba(236,184,132,.75)'); for (let i = 0; i < 44; i++) { const z = -318 + i * 14.6; if (Math.abs(z - 4) < 7) continue; const x = shoreX(z) + 24 + (i % 2) * 12, L = 15 * k, B = Math.max(1.6, 3 * k), a = X(x), b = Z(z); c.beginPath(); c.moveTo(a - L, b); c.quadraticCurveTo(a, b - B, a + L, b - B * 0.7); c.lineTo(a + L * 1.12, b - B * 1.4); c.lineTo(a + L * 1.05, b + B * 0.4); c.quadraticCurveTo(a, b + B, a - L, b); c.fillStyle = GLAZE; c.fill(); }
    const bank: [number, number][] = [[-344, -334], [-262, -314], [-236, -262], [-233, -90], [-233, -7]]; for (const s of [1, -1]) { const p = bank.map(([x, z]) => [x, z * s] as const); for (let i = 0; i + 1 < p.length; i++) { brushLine(c, X(p[i][0]), Z(p[i][1]), X(p[i + 1][0]), Z(p[i + 1][1]), Math.max(2.5, 3.6 * k), GLAZE, i + 3); const n = Math.max(2, Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * k / 9)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = X(p[i][0] + (p[i + 1][0] - p[i][0]) * t), y = Z(p[i][1] + (p[i + 1][1] - p[i][1]) * t); c.fillStyle = GLAZE; c.fillRect(x + 1, y - 0.6, 5, 1.3); } } } }
  // the city: streets scratched through the glaze of its roofs, walls, towers, the high town
  { const poly = (p: readonly (readonly [number, number])[]) => { c.beginPath(); p.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.closePath(); }; poly(WALL); c.fillStyle = 'rgba(120,62,32,.72)'; c.fill(); for (const s of STREET_PLAN) way(s.pts, Math.max(0.8, s.w * k * (s.kind === 'main' ? 1.1 : 1)), PALE);
    const rim: [number, number][] = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), R = rimR(x, z, 1); return [CITADEL.cx + x * R, CITADEL.cz + z * R]; }); poly(rim); c.fillStyle = '#e2ab78'; c.fill(); c.lineWidth = Math.max(1.6, 3 * k); c.strokeStyle = GLAZE; c.stroke();
    c.fillStyle = 'rgba(120,62,32,.8)'; for (const [x, z, a, b] of [[526, 0, 15, 12], [480, 27, 9, 7], [488, -27, 11, 6], [512, 48, 8, 6]]) c.fillRect(X(x - a), Z(z - b), a * 2 * k, b * 2 * k);
    way(WALL.slice(0), Math.max(2.4, 5.2 * k), GLAZE); for (const [x, z] of WALL) { const q = Math.max(2.2, 6.5 * k); c.fillStyle = GLAZE; c.fillRect(X(x) - q, Z(z) - q, q * 2, q * 2); } for (const q of Object.values(GATES)) { c.fillStyle = PALE; c.beginPath(); c.arc(X(q.x), Z(q.z), Math.max(2, 3.6 * k), 0, 7); c.fill(); } }
  // men in their lines
  const A = g.army; if (A) for (const b of A.bands) { if (b.state === 'gone' || !b.alive) continue; const L = A.lanes[b.lane].l, n = b.files * b.dx / 2, a = A.at(b.s, L - n), e = A.at(b.s, L + n), d = Math.max(3, Math.ceil(b.alive / b.files) * 1.4 * k); brushLine(c, X(a[0]), Z(a[1]), X(e[0]), Z(e[1]), d, b.side ? '#23406e' : RED, b.id + 2); }
  // names, each where it covers nothing already written
  const taken: [number, number, number, number][] = [], clash = (a: number, b: number, w: number, h: number) => taken.some((t) => a < t[0] + t[2] && a + w > t[0] && b < t[1] + t[3] && b + h > t[1]);
  const p = g.hand?.f, marks = g.hud.points(), size = (small ? 11.5 : 13.5) * clamp(g.set.text, 1, 1.6); c.font = `${size + 2}px ${getComputedStyle(document.body).fontFamily}`; c.textBaseline = 'middle';
  const word = (t: string, x: number, y: number, s: number, col: string, dot: string | null) => { const w = c.measureText(t).width + 6, h = size + 5; for (const q of s === 0 ? [0, 1, -1] : [s, -s, 0]) { const a = q === 0 ? x - w / 2 : q > 0 ? x + 8 : x - 8 - w, b = q === 0 ? y + 7 : y - h / 2; if (a < 3 || a + w > W - 3 || b < 3 || b + h > H - 3 || clash(a, b, w, h)) continue; taken.push([a, b, w, h]); if (dot) { c.fillStyle = dot; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); } c.lineWidth = 4; c.strokeStyle = 'rgba(224,166,114,.92)'; c.lineJoin = 'round'; c.strokeText(t, a + 3, b + h / 2); c.fillStyle = col; c.fillText(t, a + 3, b + h / 2); return; } if (dot) { c.fillStyle = dot; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); } };
  if (p) taken.push([X(p.x) - 11, Z(p.z) - 11, 22, 22]); for (const m of marks) { const x = clamp(X(m.x), 10, W - 10), y = clamp(Z(m.z), 10, H - 10); taken.push([x - 9, y - 9, 18, 18]); }
  if (sheet === 'plain') for (const [t, x, z, s] of [['ILIOS', 474, -112, 26], ['THE SHIPS', -318, 168, 17], ['SCAMANDER', 14, 246, 13]] as const) { const h = s * W / 1000; taken.push([X(x) - h * t.length * 0.45, Z(z) - h * 0.2, h * t.length * 0.9, h * 1.5]); paint(c, t, X(x), Z(z), { size: h, fill: GLAZE, align: 0.5, hand: 0.4 }); }
  for (const [t, x, z, on, s] of PLACES) if (on.includes(key)) word(t, X(x), Z(z), s, GLAZE, GLAZE);
  // who there is to talk to: a full dot for those with something new to say
  if (sheet !== 'plain') { const l = (g.mode as unknown as { speakers?: () => { x: number; z: number; name: string; fresh: boolean }[] } | null)?.speakers?.() ?? []; for (const q of l.sort((a, b) => +b.fresh - +a.fresh)) if (q.fresh) word(q.name, X(q.x), Z(q.z), 1, RED, RED); else { c.strokeStyle = GLAZE; c.lineWidth = 1.4; c.beginPath(); c.arc(X(q.x), Z(q.z), 3, 0, 7); c.stroke(); } }
  // north, by the vase painter's rule that up is up
  { const x = W - 26, y = 40; c.strokeStyle = c.fillStyle = GLAZE; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y - 8); c.stroke(); c.beginPath(); c.moveTo(x - 5, y - 6); c.lineTo(x, y - 17); c.lineTo(x + 5, y - 6); c.fill(); paint(c, 'N', x, y - 34, { size: 11, fill: GLAZE, align: 0.5 }); }
  // what is asked of you, and you
  for (const m of marks) { const x = clamp(X(m.x), 10, W - 10), y = clamp(Z(m.z), 10, H - 10); c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = RED; c.strokeStyle = '#f6dcb8'; c.lineWidth = 2; c.fillRect(-5.5, -5.5, 11, 11); c.strokeRect(-5.5, -5.5, 11, 11); c.restore(); if (m.label) word(m.label, x, y, 1, RED, null); }
  if (p) { const x = clamp(X(p.x), 12, W - 12), y = clamp(Z(p.z), 12, H - 12); c.save(); c.translate(x, y); c.rotate(Math.PI - p.yaw); c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(0, 4.5); c.lineTo(-8, 9); c.closePath(); c.fillStyle = '#fff2dc'; c.strokeStyle = GLAZE; c.lineWidth = 2.4; c.stroke(); c.fill(); c.restore(); }
}
/** Sea, sand, grass and hill, from the height of the ground itself. */
function land(c: C2, g: Game, W: number, H: number, x0: number, z0: number, k: number) {
  const q = 3, w = Math.ceil(W / q), h = Math.ceil(H / q), im = new ImageData(w, h), Y = new Float32Array((w + 1) * (h + 1)); for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) Y[j * (w + 1) + i] = g.world.y(x0 + (i * q) / k, z0 + (j * q) / k); const m = q / k;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, y = Y[a], dx = (Y[a + 1] - y) / m, dz = (Y[a + w + 1] - y) / m, x = x0 + (i * q) / k, sea = y < 0.05 && x < -330, o = (j * w + i) * 4, lit = clamp(1 + (dx * 1.1 + dz * 0.9) * 0.55, 0.66, 1.16), hill = sat((y - 9) / 60) * 0.12, n = ((Math.imul(i * 73856093 ^ j * 19349663, 1274126177) >>> 24) / 255 - 0.5) * 7; const [R, G, B] = sea ? [34, 23, 17] : [206 - 60 * hill, 139 - 70 * hill, 88 - 60 * hill]; im.data[o] = R * (sea ? 1 : lit) + n; im.data[o + 1] = G * (sea ? 1 : lit) + n; im.data[o + 2] = B * (sea ? 1 : lit) + n; im.data[o + 3] = 255; }
  const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d')!.putImageData(im, 0, 0); c.fillStyle = CLAY; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, w * q, h * q);
  // waves: running hooks in rows, as on a cup's rim
  c.strokeStyle = 'rgba(221,160,108,.5)'; c.lineWidth = 1.3; for (let j = 0; j * 26 < H; j++) for (let i = 0; i * 24 < W; i++) { const px = i * 24 + (j % 2) * 12 + 8, py = j * 26 + 14, x = x0 + px / k, z = z0 + py / k; if (g.world.y(x + 22 / k, z) > -0.4 || g.world.y(x, z) > -0.4 || x > -330) continue; c.beginPath(); c.arc(px, py, 5, Math.PI * 0.95, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(px + 7, py - 1, 3, Math.PI * 1.1, Math.PI * 0.6, true); c.stroke(); }
}
