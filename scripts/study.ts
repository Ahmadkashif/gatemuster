// 1. Plans the gates for one match from the other three, then lets the people of that match arrive as they really did.
// 2. For 60 made-up events, compares the paid hours of our shifts with keeping the highest number of the evening on duty all the time.
// Usage: node scripts/study.ts
import { writeFileSync } from "node:fs";
import { arrivals, type Event, lanesFor, lanesForAll, plan, queue, rate, SLOT, START, VENUES, worst } from "../src/engine/index.ts";
import { MATCHES } from "../src/engine/measured.ts";

let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const LIMIT = 10, names = Object.keys(MATCHES), ways = ["average", "same", "peak", "one", "three", "ours"] as const;
const out = Object.fromEntries(ways.map((w) => [w, { over: 0, waits: [] as number[], hours: 0 }]));
let cases = 0;
for (const real of names) for (let k = 0; k < 50; k++) {
  const others = names.filter((n) => n !== real), mean = MATCHES[real].map((_, i) => others.reduce((s, n) => s + MATCHES[n][i], 0) / 3);
  const e: Event = { ...START, crowd: Math.round(500 + rnd() * 9500), doors: 70, start: 76, end: 84, maxWait: LIMIT }, per = rate([6, 12, 20][Math.floor(rnd() * 3)]);
  const guess = arrivals(e, mean), came = arrivals(e, MATCHES[real]), slots = 7; // from the doors to 15 minutes after the start
  const one = lanesFor(guess, 200, per, LIMIT).lanes.slice(0, slots);
  const days = (moves: number[]) => others.flatMap((n) => moves.map((by) => arrivals(e, MATCHES[n].map((_, i, a) => a[i - by] ?? 0))));
  const three = lanesForAll(days([0]), 200, per, LIMIT).lanes.slice(0, slots), ours = lanesForAll(days([-5, 0, 5]), 200, per, LIMIT).lanes.slice(0, slots);
  const flat = (n: number) => new Array<number>(slots).fill(n), paid = ours.reduce((a, b) => a + b);
  const plans = { average: flat(Math.ceil(e.crowd / (per * (e.start - e.doors) * SLOT))), same: flat(Math.ceil(paid / slots)), peak: flat(Math.max(...ours)), one, three, ours };
  cases++;
  for (const w of ways) { const long = worst(came, queue(came, plans[w], per).wait); out[w].waits.push(long); if (long > LIMIT + 0.5) out[w].over++; out[w].hours += (plans[w].reduce((a, b) => a + b) * SLOT) / 60; }
}
const pick = (a: number[], q: number) => Math.round([...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] * 10) / 10;
const result = { cases, limit: LIMIT, ways: Object.fromEntries(ways.map((w) => [w, { over: out[w].over, median: pick(out[w].waits, 0.5), worst: pick(out[w].waits, 1), hours: Math.round(out[w].hours) }])) };
const events = Array.from({ length: 60 }, (_, i) => {
  const id = (["street", "field", "hall"] as const)[i % 3], long = 8 + Math.floor(rnd() * 17), alcohol = rnd() < 0.4;
  const e: Event = { ...START, crowd: Math.round(id === "hall" ? 300 + rnd() * 1200 : 1000 + rnd() * 5000), shape: id === "street" ? "day" : "start", doors: 60, start: id === "street" ? 60 : 66, end: 66 + long, alcohol, barEnd: 62 + long, search: (["ticket", "look", "wand"] as const)[Math.floor(rnd() * 3)] };
  const p = plan(VENUES[id], e); return { ours: p.paid / 4, peak: (p.peak * (p.to - p.from)) / 4 };
});
const cut = events.map((x) => 1 - x.ours / x.peak);
Object.assign(result, { events: { count: events.length, ours: Math.round(events.reduce((n, x) => n + x.ours, 0)), peak: Math.round(events.reduce((n, x) => n + x.peak, 0)), least: Math.min(...cut), median: [...cut].sort((a, b) => a - b)[30], most: Math.max(...cut) } });
writeFileSync(new URL("../src/engine/study.json", import.meta.url), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 1));
