// A small workshop that takes orders by urgency and works on them in slices. It runs inside the workers; when workers are
// not to be had, the engine runs one itself, a few milliseconds a frame.
import { render, type Job, type Sound } from './bank.ts';

export interface Order { id: number; /** smaller is sooner */ pri: number; job: Job }
interface Open extends Order { g: Generator<void, Sound, void> | null }
export class Shop {
  open: Open[] = []; done: (id: number, s: Sound | null) => void;
  constructor(done: (id: number, s: Sound | null) => void) { this.done = done; }
  add(o: Order) { this.open.push({ ...o, g: null }); }
  drop(ids: readonly number[]) { this.open = this.open.filter((o) => !ids.includes(o.id)); }
  /** Work for about `ms`; true while anything is left. */
  run(ms: number): boolean {
    const t = performance.now();
    while (this.open.length) {
      let b = this.open[0]; for (const o of this.open) if (o.pri < b.pri || (o.pri === b.pri && o.g && !b.g)) b = o;
      let s: Sound | null = null, end = true;
      try { b.g ??= render(b.job); const q = b.g.next(); end = !!q.done; if (q.done) s = q.value; } catch { s = null; }
      if (end) { this.open.splice(this.open.indexOf(b), 1); this.done(b.id, s); }
      if (performance.now() - t >= ms) break;
    }
    return this.open.length > 0;
  }
}
