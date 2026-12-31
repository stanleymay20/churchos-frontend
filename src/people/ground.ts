/** Where people can walk, and how they get there: a grid, a search, and a path with the corners cut. */
export type Spot = [number, number];
export class Ground {
  readonly wide: number; readonly deep: number; private shut: Uint8Array;
  constructor(readonly x0: number, readonly z0: number, x1: number, z1: number, readonly cell: number, blocked: (x: number, z: number) => boolean) {
    this.wide = Math.ceil((x1 - x0) / cell); this.deep = Math.ceil((z1 - z0) / cell); this.shut = new Uint8Array(this.wide * this.deep);
    for (let j = 0; j < this.deep; j++) for (let i = 0; i < this.wide; i++) if (blocked(...this.centre(i, j))) this.shut[j * this.wide + i] = 1;
  }
  private centre(i: number, j: number): Spot { return [this.x0 + (i + 0.5) * this.cell, this.z0 + (j + 0.5) * this.cell]; }
  private index(x: number, z: number): [number, number] { return [Math.floor((x - this.x0) / this.cell), Math.floor((z - this.z0) / this.cell)]; }
  private open(i: number, j: number, avoid?: [number, number, number]) {
    if (i < 0 || j < 0 || i >= this.wide || j >= this.deep || this.shut[j * this.wide + i]) return false;
    if (!avoid) return true; const [x, z] = this.centre(i, j); return Math.hypot(x - avoid[0], z - avoid[1]) > avoid[2];
  }
  free(x: number, z: number) { return this.open(...this.index(x, z)); }
  /** Can you walk straight from a to b? */
  clear(a: Spot, b: Spot, avoid?: [number, number, number]) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (this.cell * 0.4)));
    for (let k = 0; k <= n; k++) if (!this.open(...this.index(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), avoid)) return false;
    return true;
  }
  nearest(x: number, z: number, avoid?: [number, number, number]): Spot | null {
    const [ci, cj] = this.index(x, z); if (this.open(ci, cj, avoid)) return [x, z];
    for (let r = 1; r < 24; r++) { let best: Spot | null = null, d = Infinity; for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !this.open(i, j, avoid)) continue; const c = this.centre(i, j), e = Math.hypot(c[0] - x, c[1] - z); if (e < d) { d = e; best = c; } } if (best) return best; }
    return null;
  }
  /** Points to walk through, ending at the goal or the nearest place that can be reached. Null when there is no way. */
  path(from: Spot, to: Spot, avoid?: [number, number, number]): Spot[] | null {
    const a = this.nearest(from[0], from[1]), b = this.nearest(to[0], to[1], avoid); if (!a || !b) return null;
    if (this.clear(a, b, avoid)) return [b];
    const [si, sj] = this.index(...a), [gi, gj] = this.index(...b), w = this.wide, size = w * this.deep, cost = new Float32Array(size).fill(Infinity), came = new Int32Array(size).fill(-1), done = new Uint8Array(size);
    const h = (i: number, j: number) => { const x = Math.abs(i - gi), z = Math.abs(j - gj); return Math.max(x, z) + 0.414 * Math.min(x, z); };
    const heap: [number, number][] = []; const push = (f: number, n: number) => { let c = heap.length; heap.push([f, n]); while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], end = heap.pop() as [number, number]; if (heap.length) { heap[0] = end; let p = 0; for (;;) { let c = p * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c += 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; p = c; } } return top[1]; };
    const start = sj * w + si, goal = gj * w + gi; cost[start] = 0; push(h(si, sj), start);
    while (heap.length) {
      const n = pop(); if (done[n]) continue; done[n] = 1; if (n === goal) break; const i = n % w, j = (n - i) / w;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || !this.open(i + di, j + dj, n === start ? undefined : avoid) || (di && dj && !(this.open(i + di, j) && this.open(i, j + dj)))) continue;
        const m = (j + dj) * w + i + di, c = cost[n] + (di && dj ? 1.414 : 1); if (c < cost[m]) { cost[m] = c; came[m] = n; push(c + h(i + di, j + dj), m); }
      }
    }
    if (came[goal] < 0) return null;
    const cells: Spot[] = [b]; for (let n = came[goal]; n >= 0 && n !== start; n = came[n]) cells.push(this.centre(n % w, Math.floor(n / w))); cells.push(a); cells.reverse();
    const out: Spot[] = []; let k = 0; while (k < cells.length - 1) { let far = cells.length - 1; while (far > k + 1 && !this.clear(cells[k], cells[far], avoid)) far -= 1; out.push(cells[far]); k = far; }
    return out;
  }
}
