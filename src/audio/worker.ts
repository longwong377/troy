import { Shop, type Order } from './jobs.ts';

const me = self as unknown as { onmessage: ((e: MessageEvent<Order[] | { drop: number[] }>) => void) | null; postMessage(m: unknown, t?: Transferable[]): void };
const shop = new Shop((id, s) => me.postMessage({ id, ch: s?.ch ?? null, sr: s?.sr ?? 0 }, s ? s.ch.map((c) => c.buffer as ArrayBuffer) : []));
// between slices the queue of messages gets its turn, so an urgent cry overtakes a long bed
const turn = new MessageChannel(); let awake = false;
const go = () => { if (shop.run(5)) turn.port2.postMessage(0); else awake = false; };
turn.port1.onmessage = go;
me.onmessage = (e) => { const m = e.data; if (Array.isArray(m)) for (const o of m) shop.add(o); else shop.drop(m.drop); if (!awake) { awake = true; go(); } };
