/** Shifts as [from, to) that put at least need[t] people on duty in every slot, for the fewest paid slots. Exact, by minimum cost flow. */
export function cover(need: number[], shortest: number, longest: number): { from: number; to: number }[] {
  // A short event is paid as one whole shortest shift, which then starts at the first slot.
  const n = Math.max(need.length, shortest), d = Array.from({ length: n }, (_, t) => need[t] ?? 0);
  if (!d.some(Boolean)) return [];
  // Node t is the start of slot t. A shift carries one person from node `from` to node `to`. An arc back by one slot is a person too many.
  type Arc = { to: number; cap: number; cost: number; back: number; from: number };
  const S = n + 1, T = n + 2, out: number[][] = Array.from({ length: n + 3 }, () => []), arcs: Arc[] = [];
  const add = (from: number, to: number, cap: number, cost: number) => { out[from].push(arcs.length); arcs.push({ from, to, cap, cost, back: arcs.length + 1 }); out[to].push(arcs.length); arcs.push({ from: to, to: from, cap: 0, cost: -cost, back: arcs.length - 1 }); };
  for (let a = 0; a < n; a++) for (let b = a + shortest; b <= Math.min(n, a + longest); b++) add(a, b, 1e6, (b - a) + 1e-3); // a little more for each extra call
  const shifts = arcs.length;
  for (let t = 0; t < n; t++) add(t + 1, t, 1e6, 0);
  let want = 0;
  for (let t = 0; t <= n; t++) { const x = (d[t] ?? 0) - (t ? d[t - 1] : 0); if (x > 0) { add(S, t, x, 0); want += x; } else if (x < 0) add(t, T, -x, 0); }
  while (want > 0) {
    const dist = new Array<number>(n + 3).fill(Infinity), via = new Array<number>(n + 3).fill(-1), inside = new Array<boolean>(n + 3).fill(false);
    dist[S] = 0; const line = [S];
    while (line.length) { const v = line.shift()!; inside[v] = false; for (const i of out[v]) { const a = arcs[i]; if (a.cap > 0 && dist[v] + a.cost < dist[a.to] - 1e-9) { dist[a.to] = dist[v] + a.cost; via[a.to] = i; if (!inside[a.to]) { inside[a.to] = true; line.push(a.to); } } } }
    if (via[T] < 0) throw new Error("No shifts can cover this");
    let push = want; for (let v = T; v !== S; v = arcs[via[v]].from) push = Math.min(push, arcs[via[v]].cap);
    for (let v = T; v !== S; v = arcs[via[v]].from) { arcs[via[v]].cap -= push; arcs[arcs[via[v]].back].cap += push; }
    want -= push;
  }
  const got: { from: number; to: number }[] = [];
  for (let i = 0; i < shifts; i += 2) for (let k = 0; k < arcs[i + 1].cap; k++) got.push({ from: arcs[i].from, to: arcs[i].to });
  return got.sort((a, b) => a.from - b.from || a.to - b.to);
}
