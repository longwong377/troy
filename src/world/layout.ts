// The lie of the land. Everything that must agree about where things are reads it from here.
// Metres. +x east (Troy, dawn), -x west (sea, sunset), +z south, +y up. The sea is y = 0.
import { clamp, fbm2, lerp, noise2, sat, smooth } from '../core/math.ts';

/** Texture layers baked for the world, and how many metres one repeat covers. */
export const LAYERS = {
  ashlar: [0, 3.2], rubble: [1, 2.4], mudbrick: [2, 2.0], plaster: [3, 3.0], plank: [4, 2.0], timber: [5, 1.5], dirt: [6, 3.0], sand: [7, 3.0],
  drygrass: [8, 3.0], rock: [9, 5.0], paving: [10, 3.0], thatch: [11, 2.0], canvas: [12, 1.5], terracotta: [13, 1.0], marble: [14, 3.0], bronze: [15, 1.0],
  shingle: [16, 2.0], mud: [17, 3.0], roofclay: [18, 2.5], fresco: [19, 4.0], hide: [20, 1.5], charred: [21, 1.5], wicker: [22, 1.0], net: [23, 1.0],
  bark: [24, 1.2], leaves: [25, 1.0], cobble: [26, 2.0], tar: [27, 2.0], logs: [28, 1.96],
} as const satisfies Record<string, readonly [number, number]>;
export type Layer = keyof typeof LAYERS;

export const PLAY = { x0: -620, x1: 740, z0: -480, z1: 480 };
export const SHORE_X = -424;

/** Scamander, north to south (the river runs to the northern shore). */
export const RIVER: readonly (readonly [number, number])[] = [[-300, -700], [-215, -520], [-150, -400], [-128, -300], [-96, -210], [-112, -120], [-84, -40], [-92, 40], [-66, 130], [-88, 220], [-58, 320], [-20, 430], [60, 560], [160, 720]];
export const RIVER_W = 11;
/** Shallow crossings on the road and to the south. */
export const FORDS: readonly (readonly [number, number])[] = [[-88, 0], [-84, 236]];
export function riverDist(x: number, z: number): number {
  x += 9 * Math.sin(z * 0.021) + 4 * Math.sin(z * 0.057); let b = 1e9; for (let i = 0; i < RIVER.length - 1; i++) { const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - ax - dx * t, z - az - dz * t); if (e < b) b = e; } return b;
}

/** Outer wall of Troy: corner points of its centre line, anticlockwise seen from above starting at the Scaean Gate. Towers stand at the corners. */
export const WALL: readonly (readonly [number, number])[] = [[304, 11], [303, 52], [314, 98], [340, 141], [380, 176], [430, 196], [484, 201], [540, 188], [590, 158], [624, 112], [640, 58], [643, 0], [638, -58], [620, -112], [586, -156], [538, -186], [484, -199], [430, -195], [382, -178], [342, -146], [314, -102], [303, -54], [304, -11]];
export const WALL_H = 10.5, WALL_T = 5.2;
/** Gates: centre, outward heading (yaw 0 faces +z), clear width. The Scaean Gate fills the gap between the first and last wall points. */
export const GATES = { scaean: { x: 304, z: 0, yaw: -Math.PI / 2, w: 6.4 }, dardanian: { x: 512, z: 194.5, yaw: 0.12, w: 4.6 }, thymbra: { x: 631.5, z: 85, yaw: 1.28, w: 4.2 } } as const;
export const CITY = { cx: 474, cz: 0, rx: 170, rz: 200 };
/** The citadel: an inner wall around a levelled hilltop. */
export const CITADEL = { cx: 512, cz: 0, rx: 66, rz: 74, y: 34, gate: { x: 446, z: 0, yaw: -Math.PI / 2, w: 5 } } as const;
export const cityR = (x: number, z: number) => { const a = (x - CITY.cx) / CITY.rx, b = (z - CITY.cz) / CITY.rz; return Math.pow(Math.pow(Math.abs(a), 2.4) + Math.pow(Math.abs(b), 2.4), 1 / 2.4); };
export const citadelR = (x: number, z: number) => { const a = (x - CITADEL.cx) / CITADEL.rx, b = (z - CITADEL.cz) / CITADEL.rz; return Math.pow(Math.pow(Math.abs(a), 3) + Math.pow(Math.abs(b), 3), 1 / 3); };

/** The road from the camp gate across the ford to the Scaean Gate, and up through the city to the citadel. */
export const ROAD: readonly (readonly [number, number])[] = [[-300, 4], [-235, 0], [-160, 6], [-88, 0], [0, -10], [110, 6], [210, 2], [304, 0], [360, -6], [410, 4], [446, 0]];
export const roadDist = (x: number, z: number) => { let b = 1e9; for (let i = 0; i < ROAD.length - 1; i++) { const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - ax - dx * t, z - az - dz * t); if (e < b) b = e; } return b; };

/** Ground height, before anything is built on it. Pure and deterministic. */
export function landY(x: number, z: number): number {
  // sea bed, beach, dunes, the camp's shelf, the plain
  const shore = SHORE_X + 9 * Math.sin(z * 0.011) + 5 * Math.sin(z * 0.031 + 1) + 90 * sat((Math.abs(z) - 420) / 260) ** 2 * (z > 0 ? -1 : 0.6), s = x - shore;
  let y = s < 0 ? Math.max(-14, s * 0.062 - 0.0004 * s * s) : 2.3 * smooth(s / 46);
  y += 0.35 * Math.exp(-(((s - 7) / 6) ** 2)) * noise2(x * 0.05, z * 0.02);
  y += 1.6 * smooth((s - 60) / 200) + 1.5 * sat((s - 260) / 420);
  const plain = smooth((s - 40) / 60);
  y += plain * (0.9 * fbm2(x * 0.0065 + 3.1, z * 0.0065, 3) + 0.16 * fbm2(x * 0.045, z * 0.045 + 9, 2));
  // hills behind the plain, north and south; Ida far to the south-east
  const edge = Math.max(0, Math.abs(z) - 330) / 300, rise = smooth(edge) * smooth((s - 60) / 240); y += rise * (16 + 26 * fbm2(x * 0.0042 + 11, z * 0.0042 + 5, 4)) + 40 * smooth((Math.abs(z) - 640) / 500) * smooth((s - 60) / 240) * (0.6 + 0.4 * fbm2(x * 0.003, z * 0.003, 3));
  y += 34 * smooth((x - 720) / 420) * (0.7 + 0.6 * fbm2(x * 0.004, z * 0.004 + 40, 4));
  // Scamander
  const rd = riverDist(x, z), worn = rd > 4 && rd < 20 ? (1.9 * noise2(x * 0.085 + 5, z * 0.085) + 1.1 * noise2(x * 0.23, z * 0.23 + 8) + 0.55 * noise2(x * 0.47 + 2, z * 0.47)) * smooth((rd - 4) / 3) * smooth((20 - rd) / 4) : 0 /* the stream has bitten into its banks here and dropped silt there */, bank = 1 - smooth((rd + worn - RIVER_W * 0.42) / (RIVER_W * 1.15)); if (bank > 0) { let ford = 0; for (const [fx, fz] of FORDS) ford = Math.max(ford, 1 - smooth((Math.hypot((x - fx) * 0.7, z - fz) - 9) / 12)); y = lerp(y, lerp(RIVER_Y(x, z) - 1.55, RIVER_Y(x, z) - 0.28, ford), bank); }
  // the hill of Troy
  const r = cityR(x, z); if (r < 1.75) {
    const out = 1 - smooth((r - 1.03) / 0.62), base = lerp(y, Math.max(y, 10.2) , out), t = sat((1 - r) / 0.62);
    y = r > 1 ? base : base + 15.8 * lerp(t, smooth(t), 0.4) + 0.5 * fbm2(x * 0.02, z * 0.02, 2) * sat((1 - r) * 8);
    const c = citadelR(x, z); if (c < 1.06) y = lerp(CITADEL.y, y, smooth((c - 0.965) / 0.09));
  }
  // the road is trodden flat where it crosses open ground
  return y;
}
/** Water level of the river (it falls gently to the north). */
export function RIVER_Y(_x: number, z: number): number { return 2.35 + 0.0011 * (z + 520); }
