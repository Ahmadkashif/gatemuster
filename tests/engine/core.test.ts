import assert from "node:assert/strict";
import test from "node:test";
import { arrivals, measured, presence } from "../../src/engine/arrivals.ts";
import { lanesFor, queue, worst } from "../../src/engine/gates.ts";
import { MATCHES } from "../../src/engine/measured.ts";
import { cover } from "../../src/engine/shifts.ts";
import type { Event } from "../../src/engine/types.ts";

let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const e: Event = { crowd: 5000, doors: 70, start: 76, end: 88, shape: "start", alcohol: true, barEnd: 84, search: "look", maxWait: 10, place: null, worship: false };

test("the measured shares add up, and most people come 10 to 30 minutes before the start, as the paper says", () => {
  for (const m of Object.values(MATCHES)) assert.equal(m.reduce((a, b) => a + b), 100000);
  const share = (a: number, b: number) => measured.slice(a + 115, b + 115).reduce((x, y) => x + y) / 100000;
  assert.ok(share(-30, -10) > 0.45, String(share(-30, -10))); assert.ok(share(0, 30) < 0.05);
});
test("everybody comes once, and nobody is inside before the doors or long after the end", () => {
  for (const shape of ["start", "early", "waiting", "day"] as const) {
    const a = arrivals({ ...e, shape }); assert.ok(Math.abs(a.reduce((x, y) => x + y) - 5000) < 1e-6);
    const p = presence({ ...e, shape }, a, 66, 94); assert.equal(p[0], 0); assert.equal(p.at(-1), 0); assert.ok(Math.max(...p) <= 5000);
  }
});
/** One person after another: the wait of each, with lanes that each take `seconds`. */
function oneByOne(times: number[], lanes: number, seconds: number) {
  const free = new Array<number>(lanes).fill(0); let most = 0;
  for (const t of times) { free.sort((a, b) => a - b); const go = Math.max(t, free[0]); most = Math.max(most, go - t); free[0] = go + seconds / 60; }
  return most;
}
test("the wait agrees with people let in one by one", () => {
  for (const lanes of [6, 8, 10]) {
    const came = arrivals({ ...e, crowd: 3000 }), times: number[] = []; let left = 0;
    came.forEach((n, m) => { left += n; const k = Math.floor(left); for (let i = 0; i < k; i++) times.push(m + i / k); left -= k; });
    const ours = worst(came, queue(came, new Array(12 * 3).fill(lanes), 5).wait), real = oneByOne(times, lanes, 12);
    assert.ok(Math.abs(ours - real) < 1.1, `${lanes} lanes: ${ours} against ${real}`);
  }
});
test("lanes keep the wait, and no slot has a lane that could be closed", () => {
  const came = arrivals(e), { lanes, coped } = lanesFor(came, 30, 5, 10);
  assert.equal(coped, true); assert.ok(worst(came, queue(came, lanes, 5).wait) <= 10.001);
  lanes.forEach((n, i) => { if (n > 1) { const less = [...lanes]; less[i]--; assert.ok(worst(came, queue(came, less, 5).wait) > 10); } });
  assert.equal(lanesFor(came, 4, 5, 10).coped, false);
});
test("small gates match a search of every plan", () => {
  for (let k = 0; k < 40; k++) {
    const came = Array.from({ length: 60 }, () => Math.floor(rnd() * 12)), most = 4, per = 3, limit = 3 + rnd() * 8;
    const { lanes, coped } = lanesFor(came, most, per, limit); let best = Infinity;
    for (let x = 0; x < most ** 4; x++) { const l = [0, 1, 2, 3].map((i) => Math.floor(x / most ** i) % most + 1); if (worst(came, queue(came, l, per).wait) <= limit + 1e-6) best = Math.min(best, l.reduce((a, b) => a + b)); }
    assert.equal(coped, best < Infinity);
    if (coped) assert.ok(lanes.reduce((a, b) => a + b) - best <= 1, `${lanes} against ${best}`);
  }
});
test("shifts cover every slot for the fewest paid hours", () => {
  for (let k = 0; k < 60; k++) {
    const need = Array.from({ length: 6 }, () => Math.floor(rnd() * 3)), got = cover(need, 3, 5);
    need.forEach((n, t) => assert.ok(got.filter((s) => s.from <= t && t < s.to).length >= n));
    assert.ok(got.every((s) => s.to - s.from >= 3 && s.to - s.from <= 5));
    // Every way to choose up to 4 shifts.
    const all: [number, number][] = []; for (let a = 0; a < 6; a++) for (let b = a + 3; b <= Math.min(6, a + 5); b++) all.push([a, b]);
    let best = Infinity; const go = (i: number, on: number[], paid: number) => { if (paid >= best) return; if (need.every((n, t) => on[t] >= n)) { best = paid; return; } if (i === all.length) return; for (let c = 0; c <= 2; c++) go(i + 1, on.map((x, t) => x + (t >= all[i][0] && t < all[i][1] ? c : 0)), paid + c * (all[i][1] - all[i][0])); };
    go(0, [0, 0, 0, 0, 0, 0], 0);
    assert.equal(got.reduce((n, s) => n + s.to - s.from, 0), best, String(need));
  }
});
