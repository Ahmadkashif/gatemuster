import { SLOT } from "./types.ts";

/** People one lane can let in each minute. Never above 11: the UK sports ground authority uses 660 an hour as its upper limit. */
export const rate = (seconds: number) => Math.min(11, 60 / seconds);

/** What happens at a gate with these lanes: the line at the end of each minute, and the wait of the last person who came in it. */
export function queue(came: number[], lanes: number[], perLane: number): { line: number[]; wait: number[] } {
  const line: number[] = [], done: number[] = [0], total: number[] = [0];
  let q = 0;
  const cap = (m: number) => (lanes[Math.min(lanes.length - 1, Math.floor(m / SLOT))] ?? 0) * perLane;
  came.forEach((n, m) => { q += n; const out = Math.min(q, cap(m)); q -= out; line.push(q); done.push(done[m] + out); total.push(total[m] + n); });
  // The wait is the time until as many have gone in as had come. After the last minute the last lanes stay open.
  const wait = came.map((n, m) => {
    if (n <= 0 && line[m] <= 1e-9) return 0;
    const target = total[m + 1] - 1e-6; let t = m;
    let in_ = done[m + 1];
    while (in_ < target) { t++; if (t > came.length + 600) return 600; in_ = t < came.length ? done[t + 1] : in_ + Math.max(cap(t), 1e-3); }
    // Within the minute the line moves evenly.
    const c = cap(t); return Math.max(0, t - m - (c > 0 ? Math.min(1, (in_ - target) / c) : 0) + (t > m ? 0 : 0));
  });
  return { line, wait };
}
export const worst = (came: number[], wait: number[]) => wait.reduce((a, w, m) => (came[m] > 0 ? Math.max(a, w) : a), 0);

/** The fewest open lanes, slot by slot, that keep every wait within the limit. With too few lanes it opens all of them when the line is long. */
export function lanesFor(came: number[], most: number, perLane: number, limit: number, tidy = true): { lanes: number[]; coped: boolean } {
  const all = new Array<number>(Math.ceil(came.length / SLOT)).fill(most);
  const least = worst(came, queue(came, all, perLane).wait);
  const coped = least <= limit + 1e-6, goal = Math.max(limit, least);
  // The inner search looks at each slot alone, so a line that runs into a slot with fewer lanes can wait longer. Then ask for a little less.
  for (let ask = goal; ask > 0.2; ask *= 0.85) {
    const lanes = search(came, most, perLane, ask);
    if (lanes && worst(came, queue(came, lanes, perLane).wait) <= goal + 1e-6) return { lanes: tidy ? trim(came, lanes, perLane, goal) : lanes, coped };
  }
  return { lanes: trim(came, all, perLane, goal), coped };
}
function trim(came: number[], lanes: number[], perLane: number, goal: number): number[] {
  const out = [...lanes];
  for (let again = true; again;) { again = false; for (let i = out.length - 1; i >= 0; i--) if (out[i] > 1) { out[i]--; if (worst(came, queue(came, out, perLane).wait) <= goal + 1e-6) again = true; else out[i]++; } }
  return out;
}
/** Lanes that keep the wait on each of these days. Opening more lanes never makes a wait longer, so the most of each slot is enough. What no day needs is taken away again. */
export function lanesForAll(days: number[][], most: number, perLane: number, limit: number): { lanes: number[]; coped: boolean } {
  const each = days.map((d) => lanesFor(d, most, perLane, limit, false)), lanes = each[0].lanes.map((_, i) => Math.max(...each.map((x) => x.lanes[i])));
  const goals = days.map((d) => Math.max(limit, worst(d, queue(d, new Array<number>(lanes.length).fill(most), perLane).wait)) + 1e-6);
  const holds = (l: number[]) => days.every((d, i) => worst(d, queue(d, l, perLane).wait) <= goals[i]);
  for (let i = lanes.length - 1; i >= 0; i--) while (lanes[i] > 1) { lanes[i]--; if (!holds(lanes)) { lanes[i]++; break; } }
  return { lanes, coped: each.every((x) => x.coped) };
}
/** Dynamic programming over the slots: the state is the length of the line, rounded up, and the lanes that were open. */
function search(came: number[], most: number, perLane: number, limit: number): number[] | null {
  const slots = Math.ceil(came.length / SLOT), longest = most * perLane * limit, N = 120, step = Math.max(longest / N, 1e-6);
  const CHANGE = 0.02, W = most + 1;
  let best = new Float64Array((N + 1) * W).fill(Infinity); best[0] = 0;
  const from: Int32Array[] = [];
  for (let s = 0; s < slots; s++) {
    const next = new Float64Array((N + 1) * W).fill(Infinity), back = new Int32Array((N + 1) * W).fill(-1);
    for (let q = 0; q <= N; q++) {
      let any = false; for (let p = 0; p < W; p++) if (best[q * W + p] < Infinity) { any = true; break; }
      if (!any) continue;
      for (let c = 1; c <= most; c++) {
        let line = q * step, ok = line <= c * perLane * limit + 1e-9;
        for (let m = s * SLOT; ok && m < Math.min(came.length, (s + 1) * SLOT); m++) { line = Math.max(0, line + came[m] - c * perLane); if (line > c * perLane * limit + 1e-9) ok = false; }
        if (!ok) continue;
        const to = Math.min(N, Math.ceil(line / step - 1e-9)) * W + c;
        for (let p = 0; p < W; p++) {
          const v = best[q * W + p] + c + (p && s ? CHANGE * Math.abs(c - p) : 0);
          if (v < next[to]) { next[to] = v; back[to] = q * W + p; }
        }
      }
    }
    from.push(back); best = next;
  }
  let at = -1; for (let i = 0; i < best.length; i++) if (best[i] < Infinity && (at < 0 || best[i] < best[at])) at = i;
  if (at < 0) return null;
  const lanes: number[] = [];
  for (let s = slots - 1; s >= 0; s--) { lanes.unshift(at % W); at = from[s][at]; }
  return lanes;
}
