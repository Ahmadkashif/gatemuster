import assert from "node:assert/strict";
import test from "node:test";
import { bid, busyDays, type Edit, type Event, FIGURES, findings, forClient, PLACES, plan, queue, rate, ruleFor, START, type Venue, VENUES, worst } from "../../src/engine/index.ts";

const E = (x: Partial<Event>): Event => ({ ...START, ...x });
const cases: [Venue, Event][] = [
  [VENUES.field, E({ crowd: 2400, place: "NY" })], [VENUES.street, E({ crowd: 6000, shape: "day", doors: 40, start: 40, end: 80, alcohol: true, barEnd: 76, search: "ticket", place: "COS" })],
  [VENUES.hall, E({ crowd: 600, alcohol: true, place: "LB" })], [VENUES.hall, E({ crowd: 300, doors: 72, start: 74, end: 80 })], [VENUES.field, E({ crowd: 900, shape: "waiting", search: "wand" })],
];
test("the rules give the numbers of the official texts", () => {
  const n = (place: Event["place"], crowd: number, indoor: boolean, x: Partial<Event> = {}, levels = 1) => { const r = ruleFor(E({ place, crowd, ...x }), { indoor, levels })!; return [r.trained, r.guards]; };
  assert.deepEqual([500, 501, 750, 751, 999, 1000, 1001].map((c) => n("NY", c, true)[0]), [0, 3, 3, 4, 4, 4, 5]);
  assert.deepEqual([501, 999, 1000].map((c) => n("GJ", c, false)[0]), [0, 0, 4]);
  assert.deepEqual([n("NY", 1000, true, { worship: true })[0], n("NY", 1001, true, { worship: true })[0]], [0, 5]);
  assert.deepEqual([1000, 1001, 2000].map((c) => n("COS", c, false)[0]), [0, 5, 8]);
  assert.deepEqual([100, 250, 251, 500].map((c) => n("FRED", c, true)[0]), [1, 1, 2, 2]);
  assert.equal(n("FRED", 500, true, { worship: true })[0], 0);
  assert.deepEqual([n("LB", 100, true, { alcohol: true })[1], n("LB", 101, true, { alcohol: true }, 2)[1], n("LB", 101, true)[1]], [2, 4, null]);
  assert.equal(ruleFor(E({ place: null }), VENUES.hall), null);
  for (const p of Object.values(PLACES)) assert.match(p.url, /^https:/);
});
test("every post is filled in every slot, nobody stands in two places, and long shifts have a break", () => {
  for (const [v, e] of cases) {
    const p = plan(v, e);
    for (let k = 0; k < p.to - p.from; k++) for (const x of p.posts) {
      const there = p.shifts.filter((s) => s.stays.some((y) => y.post === x.id && y.from <= p.from + k && p.from + k < y.to)).length;
      assert.equal(there, x.need[k], `${v.name} ${x.name} slot ${k}`);
    }
    for (const s of p.shifts) {
      assert.ok(s.to - s.from >= FIGURES.shortest && s.to - s.from <= FIGURES.longest);
      assert.equal(s.stays[0].from, s.from); assert.equal(s.stays.at(-1)!.to, s.to);
      s.stays.slice(1).forEach((y, i) => assert.equal(y.from, s.stays[i].to));
      assert.equal(s.stays.filter((y) => y.post === "break").length, s.to - s.from > FIGURES.breakAfter ? 1 : 0);
    }
    assert.ok(p.paid <= p.peak * Math.max(p.to - p.from, FIGURES.shortest));
  }
});
test("gates keep the wait on every measured day", () => {
  const [v, e] = cases[0], p = plan(v, e), all = v.doors.reduce((s, d) => s + d.share, 0);
  for (const g of p.gates) {
    assert.ok(g.coped && g.worst <= e.maxWait + 0.01);
    for (const day of busyDays(e)) { const c = day.map((x) => (x * v.doors.find((d) => d.id === g.id)!.share) / all); assert.ok(worst(c, queue(c, g.lanes, rate(FIGURES.seconds.look)).wait) <= e.maxWait + 0.01); }
  }
});
test("crowd managers and guards never fall under the rule from the doors to the end, and a cut is said out loud", () => {
  for (const [v, e] of cases) assert.deepEqual(findings(v, e, FIGURES, [], plan(v, e)).filter((x) => x.kind === "rule"), []);
  const [v, e] = cases[2], cut: Edit[] = [{ post: "rule:guards", from: 60, to: 100, count: 0 }, { post: "walk:floor", from: 60, to: 100, count: 0 }], said = findings(v, e, FIGURES, cut, plan(v, e, FIGURES, cut));
  assert.ok(said.some((x) => x.kind === "rule" && /at least 12 guards/.test(x.text)), JSON.stringify(said));
  assert.ok(said.some((x) => x.kind === "figure"));
});
test("fewer people at a gate make a longer line, and the plan says so", () => {
  const [v, e] = cases[0], cut: Edit[] = [{ post: "gate:north", from: 60, to: 100, count: 2 }], p = plan(v, e, FIGURES, cut);
  assert.ok(p.gates[0].worst > 20 && !p.gates[0].coped); assert.ok(findings(v, e, FIGURES, cut, p).some((x) => /North gate: the wait reaches/.test(x.text)));
});
test("a post of your own is planned, and a venue too small for the crowd says so", () => {
  const [v, e] = cases[3], p = plan(v, e, FIGURES, [{ own: "a", name: "Coat room", at: null, role: "guard", from: 72, to: 80, count: 1 }]);
  assert.equal(p.posts.find((x) => x.name === "Coat room")!.need[2], 1);
  assert.equal(plan(VENUES.hall, E({ crowd: 9000, search: "wand" })).gates[0].coped, false);
});
test("the bid adds up in cents, and the client's copy has no pay, cost or margin", () => {
  const p = plan(...cases[2]), b = bid(p, { pay: { guard: 1850, lead: 2400 }, bill: { guard: 3275, lead: 4200 }, onTop: 14, extras: [{ name: "Radios", cents: 15000 }] });
  assert.equal(b.lines.reduce((n, l) => n + l.hours, 0), p.paid / 4);
  assert.equal(b.price, b.lines.reduce((n, l) => n + Math.round(l.hours * l.rate), 0) + 15000); assert.ok(b.margin! > 0.2 && b.margin! < 0.5);
  assert.doesNotMatch(JSON.stringify(forClient(b)), /pay|cost|margin/);
});
