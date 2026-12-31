// Who works which shift. The machine suggests, the planner decides. Nothing here may import zod.
import type { Plan, Shift } from "../engine/index.ts";
import { absolute, type Busy, dayText, type Doc, type Guard, postName, span } from "./view.ts";
import { clock } from "../engine/index.ts";

export type Warning = { shift: string | null; text: string };
const overlap = (a: { from: number; to: number }, b: { from: number; to: number }) => a.from < b.to && b.from < a.to;

/** What is wrong with putting this guard on this shift, in words. Empty when nothing is. */
export function problems(d: Doc, p: Plan, s: Shift, g: Guard, busy: Busy[]): string[] {
  const out: string[] = [], mine = { from: absolute(d.date, s.from), to: absolute(d.date, s.to) };
  for (const x of p.shifts) if (x.id !== s.id && d.roster[x.id] === g.id && overlap(x, s)) out.push(`${g.name} is already on another shift here, ${span(x)}.`);
  for (const b of busy) if (b.guard === g.id && overlap(b, mine)) out.push(`${g.name} works at ${b.event} at the same time.`);
  if (s.role === "lead" && !g.lead) out.push(`${g.name} is not marked as a supervisor.`);
  if (g.licenseEnds && g.licenseEnds < d.date) out.push(`${g.name}'s guard license ended on ${dayText(g.licenseEnds)}.`);
  return out;
}
/** How many trained crowd managers are on duty, slot by slot, with the people chosen so far. */
export function trainedOnDuty(d: Doc, p: Plan, guards: Guard[]): number[] {
  const trained = new Set(guards.filter((g) => g.trained).map((g) => g.id)), watches = new Set(p.posts.filter((x) => x.watches).map((x) => x.id)), out = new Array<number>(p.to - p.from).fill(0);
  for (const s of p.shifts) if (trained.has(d.roster[s.id])) for (const y of s.stays) if (watches.has(y.post)) for (let k = y.from; k < y.to; k++) if (k - p.from < out.length) out[k - p.from]++;
  return out;
}
export function warnings(d: Doc, p: Plan, guards: Guard[], busy: Busy[]): Warning[] {
  const out: Warning[] = [], open = p.shifts.filter((s) => !d.roster[s.id]);
  for (const s of p.shifts) { const g = guards.find((x) => x.id === d.roster[s.id]); if (g) for (const text of problems(d, p, s, g, busy)) out.push({ shift: s.id, text }); }
  if (open.length) out.push({ shift: null, text: open.length === 1 ? "One shift has nobody yet." : `${open.length} shifts have nobody yet.` });
  if (p.trained) {
    const on = trainedOnDuty(d, p, guards), a = d.facts.doors - p.from, b = d.facts.end - p.from; let low = a;
    for (let k = a; k < b; k++) if (on[k] < on[low]) low = k;
    if (on[low] < p.trained) out.push({ shift: null, text: `The rule asks for ${p.trained} trained crowd managers on duty. At ${clock(p.from + low)} this roster has ${on[low]}.` });
  }
  return out;
}
/** Puts free and qualified people on the open shifts. Nobody is moved, and nobody gets a shift with a problem. */
export function fill(d: Doc, p: Plan, guards: Guard[], busy: Busy[]): Record<string, string> {
  const next: Doc = { ...d, roster: { ...d.roster } }, used = new Map<string, number>(), watches = new Set(p.posts.filter((x) => x.watches).map((x) => x.id));
  const watching = (s: Shift) => s.stays.reduce((n, y) => n + (watches.has(y.post) ? y.to - y.from : 0), 0);
  for (const id of Object.values(next.roster)) used.set(id, (used.get(id) ?? 0) + 1);
  for (const s of p.shifts.filter((x) => !next.roster[x.id]).sort((a, b) => Number(b.role === "lead") - Number(a.role === "lead") || watching(b) - watching(a) || a.from - b.from)) {
    const w = watching(s) > 0;
    // Supervisors are kept for supervisor shifts, and trained people for posts that watch the crowd, while others are free.
    const rank = (g: Guard) => (used.get(g.id) ?? 0) * 10 + (s.role === "guard" && g.lead ? 4 : 0) + (g.trained === w ? 0 : 2);
    const g = guards.filter((x) => !problems(next, p, s, x, busy).length).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))[0];
    if (g) { next.roster[s.id] = g.id; used.set(g.id, (used.get(g.id) ?? 0) + 1); }
  }
  return next.roster;
}
/** Keeps people on their shift when the plan changes, as long as a shift with the same hours is still there. */
export function carry(before: Plan, after: Plan, roster: Record<string, string>): { roster: Record<string, string>; lost: string[] } {
  const out: Record<string, string> = {}, lost: string[] = [], key = (s: Shift) => `${s.role} ${s.from} ${s.to}`;
  const main = (s: Shift) => s.stays.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a)).post;
  const had = before.shifts.filter((s) => roster[s.id]), done = new Set<string>();
  // First those whose main post is the same too, then anyone with the same hours.
  for (const strict of [true, false]) for (const s of had) {
    if (done.has(s.id)) continue;
    const to = after.shifts.find((x) => !out[x.id] && key(x) === key(s) && (!strict || main(x) === main(s)));
    if (to) { out[to.id] = roster[s.id]; done.add(s.id); }
  }
  for (const s of had) if (!done.has(s.id)) lost.push(roster[s.id]);
  return { roster: out, lost: [...new Set(lost)] };
}
export const messageFor = (company: string, d: Doc, p: Plan, s: Shift, when: string) => `${company}: ${d.name}, ${when}. Your shift is ${span(s)}${d.site ? ` at ${d.site}` : ""}. ${s.stays.map((y) => `${clock(y.from)} ${postName(p, y.post)}`).join(", ")}.`;
