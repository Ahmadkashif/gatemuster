import { arrivals, busyDays, presence } from "./arrivals.ts";
import { lanesForAll, queue, rate, worst } from "./gates.ts";
import { ruleFor } from "./rules.ts";
import { cover } from "./shifts.ts";
import { type Event, type Figures, type Gate, type Plan, type Post, type Role, type Shift, SLOT, type Venue, type Why } from "./types.ts";

export const FIGURES: Figures = {
  seconds: { ticket: 6, look: 12, wand: 20, arch: 9 }, perLane: { ticket: 1, look: 1, wand: 2, arch: 2 },
  roam: 250, roamAlcohol: 150, exit: 1, exitEnd: 2, bar: 1, stage: 20, backstage: 1, parking: 2,
  perSupervisor: 10, before: 2, after: 3, shortest: 16, longest: 48, breakAfter: 24, breakSlots: 2,
};
export const SEARCH = { ticket: "Ticket check only", look: "Look into bags", wand: "Bags and a hand wand", arch: "Walk-through detector and bags" } as const;
/** A change by the planner: another number at a post for a time, or a post of their own. */
export type Edit = { post: string; from: number; to: number; count: number; by?: string } | { own: string; name: string; at: string | null; role: Role; from: number; to: number; count: number };

const fig = (text: string): Why => ({ kind: "figure", text });
const people = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;

export function plan(v: Venue, e: Event, f: Figures = FIGURES, edits: Edit[] = []): Plan {
  const from = e.doors - f.before, to = e.end + f.after, n = to - from, open = e.doors - from, close = e.end - from;
  const came = arrivals(e), days = busyDays(e), present = presence(e, came, from, to);
  const posts: Post[] = [], gates: Gate[] = [];
  const spread = (a: number, b: number, count: number) => Array.from({ length: n }, (_, k) => (k >= a && k < b ? count : 0));
  const put = (id: string, at: string | null, name: string, need: number[], why: Why[], role: Role = "guard") => { posts.push({ id, at, name, role, need, why, watches: false }); };
  const edited = (id: string, need: number[]) => { for (const x of edits) if ("post" in x && x.post === id) for (let k = Math.max(0, x.from - from); k < Math.min(n, x.to - from); k++) need[k] = x.count; return need; };
  const isEdited = (id: string) => edits.some((x) => "post" in x && x.post === id);

  const ways = v.doors.filter((d) => d.kind === "gate" && d.lanes > 0), all = ways.reduce((s, d) => s + d.share, 0) || 1;
  const per = rate(f.seconds[e.search]), staff = f.perLane[e.search];
  for (const d of ways) {
    const here = came.map((x) => (x * d.share) / all), part = d.share / all, theirs = days.map((x) => x.map((y) => y * part)), { lanes, coped } = lanesForAll(theirs, d.lanes, per, e.maxWait);
    const need = edited(`gate:${d.id}`, Array.from({ length: n }, (_, k) => (k < open ? lanes[0] * staff : k < close ? lanes[k - open] * staff : f.exitEnd)));
    // With fewer people than planned, fewer lanes are open, and the line shows it.
    const real = lanes.map((_, i) => Math.min(d.lanes, Math.floor(need[open + i] / staff))), q = queue(here, real, per), long = Math.max(...theirs.map((x) => worst(x, queue(x, real, per).wait)));
    gates.push({ id: d.id, name: d.name, lanes: real, line: q.line, wait: q.wait, worst: long, open: d.lanes, coped: isEdited(`gate:${d.id}`) ? long <= e.maxWait + 1e-6 : coped });
    put(`gate:${d.id}`, d.id, d.name, need, [fig(`${Math.round((d.share / all) * 100)}% of the crowd comes this way. One line takes ${f.seconds[e.search]} seconds a person and ${staff === 1 ? "one guard" : `${staff} guards`}. The number of lines keeps the wait within ${e.maxWait} minutes on ${days.length > 1 ? "each of the days we measured against" : "such a day"}${coped ? "" : ", as far as this gate allows"}.`)]);
  }
  for (const d of v.doors.filter((x) => x.kind === "exit")) put(`exit:${d.id}`, d.id, d.name, edited(`exit:${d.id}`, spread(open, close, f.exit).map((x, k) => (k >= close - 1 ? f.exitEnd : x))), [fig(`${f.exit} at each exit while people are inside, ${f.exitEnd} when they leave.`)]);
  for (const a of v.areas) {
    const id = `${a.kind}:${a.id}`;
    if (a.kind === "bar" && e.alcohol) put(id, a.id, a.name, edited(id, spread(open, Math.min(n, e.barEnd - from + 1), f.bar)), [fig(`${f.bar} at each bar until 15 minutes after the last drink.`)]);
    if (a.kind === "stage") put(id, a.id, a.name, edited(id, spread(open, close + 1, Math.max(1, Math.ceil(a.w / f.stage)))), [fig(`One for each ${f.stage} feet along the front of ${Math.round(a.w)} feet.`)]);
    if (a.kind === "backstage") put(id, a.id, a.name, edited(id, spread(0, n, f.backstage)), [fig(`${f.backstage} at the door from the first to the last minute.`)]);
    if (a.kind === "parking") put(id, a.id, a.name, edited(id, spread(0, n, f.parking)), [fig(`${f.parking} for each parking area.`)]);
  }
  // Guards who walk among the crowd, shared over the areas by their size.
  const floors = v.areas.filter((a) => a.kind === "floor" || a.kind === "seats"), size = floors.reduce((s, a) => s + a.w * a.h, 0), ratio = e.alcohol ? f.roamAlcohol : f.roam;
  const walk = present.map((p, k) => (k >= open && p > 0 ? Math.max(Math.min(2, floors.length * 2), Math.ceil(p / ratio)) : 0));
  const parts = walk.map((w) => share(w, floors.map((a) => (a.w * a.h) / size)));
  floors.forEach((a, i) => put(`walk:${a.id}`, a.id, a.name, edited(`walk:${a.id}`, parts.map((p) => p[i])), [fig(`One guard walking for every ${people(ratio)} inside${e.alcohol ? ", because alcohol is served" : ""}, shared over the areas by size.`)]));

  for (const x of edits) if ("own" in x) put(`own:${x.own}`, x.at, x.name, spread(x.from - from, x.to - from, x.count), [{ kind: "yours", text: "Added by you." }], x.role);

  const rule = ruleFor(e, v), guardsAt = (k: number) => posts.reduce((s, p) => s + (p.role === "guard" ? p.need[k] : 0), 0);
  if (rule?.guards) {
    const extra = Array.from({ length: n }, (_, k) => (k >= open && k < close ? Math.max(0, rule.guards! - guardsAt(k)) : 0));
    if (extra.some(Boolean)) put("rule:guards", floors[0]?.id ?? null, "More guards for the city's number", edited("rule:guards", extra), [{ kind: "rule", text: `${rule.place.body} asks for at least ${rule.guards} guards for ${people(e.crowd)}. These come on top of the posts above.` }]);
  }
  const command = v.areas.find((a) => a.kind === "command");
  put("lead:command", command?.id ?? null, command?.name ?? "Radio and log", edited("lead:command", spread(0, n, 1)), [fig("One person keeps the radio and writes down what happens.")], "lead");
  put("lead:super", null, "Supervisors", edited("lead:super", Array.from({ length: n }, (_, k) => Math.ceil(guardsAt(k) / f.perSupervisor))), [fig(`One supervisor for every ${f.perSupervisor} guards on duty.`)], "lead");

  // Trained crowd managers are people who also hold a post that lets them watch the crowd and the exits.
  // The text gives one number for the event, so it is kept from the doors to the end. People are added only while too few are on duty.
  const trained = rule?.trained ?? 0;
  if (trained) {
    for (const p of posts) p.watches = WATCH.some((x) => p.id.startsWith(x));
    const extra = Array.from({ length: n }, (_, k) => (k >= open && k < close ? Math.max(0, trained - posts.reduce((s, p) => s + (p.watches ? p.need[k] : 0), 0)) : 0));
    if (extra.some(Boolean)) { put("rule:trained", floors[0]?.id ?? null, "Walking crowd managers", edited("rule:trained", extra), [{ kind: "rule", text: `${rule!.place.source} asks for ${trained} trained crowd managers for ${people(e.crowd)}. While fewer people walk the crowd, these make up the number.` }]); posts.at(-1)!.watches = true; }
  }

  for (const p of posts) if (isEdited(p.id)) p.why.unshift({ kind: "yours", text: "Changed by you." });
  const shifts = [...staffed(posts, "guard", from, f), ...staffed(posts, "lead", from, f)];
  const onDuty = Array.from({ length: Math.max(n, ...shifts.map((s) => s.to - from)) }, (_, k) => shifts.filter((s) => s.from - from <= k && k < s.to - from).length);
  return { from, to, gates, posts: posts.filter((p) => p.need.some(Boolean) || isEdited(p.id)), shifts, present, peak: Math.max(0, ...onDuty), trained, onDuty, paid: shifts.reduce((s, x) => s + x.to - x.from, 0) };
}
const WATCH = ["lead:super", "walk", "exit", "stage", "own", "rule"];
/** Splits a whole number by weights, largest remainder first. */
export function share(n: number, w: number[]): number[] {
  const x = w.map((y) => n * y), out = x.map(Math.floor); let left = Math.round(n - out.reduce((a, b) => a + b, 0));
  for (const i of x.map((y, k) => [y - Math.floor(y), k] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((y) => y[1])) if (left-- > 0) out[i]++;
  return out;
}

/** Paid shifts for the posts of one role, with a break in each long shift, and where each person stands. */
function staffed(posts: Post[], role: Role, start: number, f: Figures): Shift[] {
  const mine = posts.filter((p) => p.role === role), n = mine[0]?.need.length ?? 0;
  const need = Array.from({ length: n }, (_, k) => mine.reduce((s, p) => s + p.need[k], 0)), ask = [...need];
  type Line = { from: number; to: number; rest: number | null };
  let lines: Line[] = [];
  for (let round = 0; round < 200; round++) {
    lines = cover(ask, f.shortest, f.longest).map((s) => ({ ...s, rest: null }));
    const free = Array.from({ length: Math.max(n, f.shortest) }, (_, k) => lines.filter((l) => l.from <= k && k < l.to).length - (need[k] ?? 0));
    let stuck = -1;
    for (const l of lines) {
      if (l.to - l.from <= f.breakAfter) continue;
      // In the middle of the shift, not in the first or last two hours, where the most people are spare.
      let best = -1, most = 0;
      for (let k = l.from + 8; k + f.breakSlots <= l.to - 8; k++) { const spare = Math.min(...free.slice(k, k + f.breakSlots)); if (spare > most) { most = spare; best = k; } }
      if (best < 0) { stuck = l.from + 8; for (let k = stuck; k + f.breakSlots <= l.to - 8; k++) if (Math.max(...ask.slice(k, k + f.breakSlots)) < Math.max(...ask.slice(stuck, stuck + f.breakSlots))) stuck = k; break; }
      l.rest = best; for (let k = best; k < best + f.breakSlots; k++) free[k]--;
    }
    if (stuck < 0) break;
    for (let k = stuck; k < Math.min(n, stuck + f.breakSlots); k++) ask[k]++;
  }
  // Stand people on posts slot by slot. Whoever can stay, stays.
  const at: (string | null)[] = lines.map(() => null), stays: Shift["stays"][] = lines.map(() => []);
  for (let k = 0; k < Math.max(n, f.shortest); k++) {
    const left = new Map(mine.map((p) => [p.id, p.need[k] ?? 0])), here = lines.map((l) => l.from <= k && k < l.to), rest = lines.map((l) => l.rest !== null && l.rest <= k && k < l.rest + f.breakSlots);
    const now: (string | null)[] = lines.map((_, i) => { const p = at[i]; if (!here[i] || rest[i] || !p || !(left.get(p)! > 0)) return null; left.set(p, left.get(p)! - 1); return p; });
    lines.forEach((_, i) => { if (!here[i] || rest[i] || now[i]) return; for (const [p, c] of left) if (c > 0) { left.set(p, c - 1); now[i] = p; break; } });
    lines.forEach((_, i) => {
      if (!here[i]) return;
      const post = rest[i] ? "break" : now[i] ?? "relief", last = stays[i].at(-1);
      if (last && last.post === post && last.to === start + k) last.to++; else stays[i].push({ post, from: start + k, to: start + k + 1 });
      // Someone on a break goes back to where they were if it is still open.
      if (!rest[i]) at[i] = now[i];
    });
  }
  return lines.map((l, i) => ({ id: `${role}-${i + 1}`, role, from: start + l.from, to: start + l.to, stays: stays[i] }));
}

export type Finding = { kind: "rule" | "figure"; text: string };
/** What the planner's own changes take away, and what the venue can't do. Shown before anyone approves. */
export function findings(v: Venue, e: Event, f: Figures, edits: Edit[], p: Plan): Finding[] {
  const out: Finding[] = [], rule = ruleFor(e, v), a = e.doors - p.from, b = e.end - p.from;
  const guards = Math.min(...Array.from({ length: b - a }, (_, k) => p.posts.reduce((n, x) => n + (x.role === "guard" ? x.need[a + k] : 0), 0)));
  if (rule?.guards && guards < rule.guards) out.push({ kind: "rule", text: `${rule.place.body} asks for at least ${rule.guards} guards. At the lowest point there are ${guards}.` });
  const held = Math.min(...Array.from({ length: b - a }, (_, k) => p.posts.reduce((s, x) => s + (x.watches ? x.need[a + k] : 0), 0)));
  if (held < p.trained) out.push({ kind: "rule", text: `${rule!.place.source} asks for ${p.trained} trained crowd managers. At the lowest point ${held} people are on posts that watch the crowd.` });
  for (const g of p.gates) if (!g.coped) out.push({ kind: "figure", text: g.worst >= 600 ? `${g.name}: nobody is there to let people in for part of the time.` : `${g.name}: the wait reaches ${Math.ceil(g.worst)} minutes. You asked for ${e.maxWait}.` });
  const plain = plan(v, e, f, edits.filter((x) => "own" in x));
  for (const id of new Set(edits.flatMap((x) => ("post" in x ? [x.post] : [])))) {
    const was = plain.posts.find((x) => x.id === id), now = p.posts.find((x) => x.id === id);
    if (was && was.need.some((n, k) => n > (now?.need[k] ?? 0))) out.push({ kind: "figure", text: `${was.name}: fewer people than our planning figure for part of the time.` });
  }
  return out;
}
export { clock } from "./clock.ts";
