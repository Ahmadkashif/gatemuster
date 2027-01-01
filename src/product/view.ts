// What the screens and the server share. Nothing here may import zod.
import { clock, type Edit, type Event, type Figures, findings, type Finding, plan, type Plan, type Rates, type Shift, type Venue } from "../engine/index.ts";

export type Status = "bid" | "won" | "lost";
export type Doc = {
  name: string; date: string; client: string; site: string; status: Status;
  venue: Venue; facts: Event; figures: Figures; edits: Edit[]; rates: Rates | null;
  /** Orders for a post, by post id. */
  orders: Record<string, string>;
  /** Who works a shift, by shift id. */
  roster: Record<string, string>;
  /** People whose shift is gone since the plan changed. */
  loose: string[];
};
export type Guard = { id: string; name: string; phone: string; email: string; lead: boolean; trained: boolean; licenseEnds: string | null; /** By event. An answer counts while the person's own shifts stay as they were. */ answers: Record<string, { key: string; ok: boolean; at: string }> };
export type Approval = { id: string; kind: "plan" | "roster"; number: number; by: string; /** The day it happened, by the company's clock at that moment. */ on: string; reason: string; findings: Finding[] };
export type Frozen = { doc: Doc; plan: Plan; people: Record<string, string> };
export type NightLine = { id: string; kind: "in" | "out" | "absent" | "move" | "note"; shift: string | null; post: string | null; text: string; by: string; struck: string | null; at: string };
export type EventView = {
  id: string; version: number; doc: Doc;
  approved: Approval | null; same: boolean;
  sent: Approval | null; sentSame: boolean;
  undo: string | null; steps: { label: string; by: string; at: string; undone: boolean }[];
  /** The company's time zone. */ tz: string;
};
/** Someone's hours at another event, in slots counted from the first day of 1970. */
export type Busy = { guard: string; event: string; from: number; to: number };

let last: { key: string; plan: Plan } | null = null;
/** The plan of an event. The newest one is kept, because several screens ask for it in a row. */
export function planOf(d: Pick<Doc, "venue" | "facts" | "figures" | "edits">): Plan {
  const key = JSON.stringify([d.venue, d.facts, d.figures, d.edits]);
  if (last?.key !== key) last = { key, plan: plan(d.venue, d.facts, d.figures, d.edits) };
  return last.plan;
}
export const findingsOf = (d: Doc, p: Plan) => findings(d.venue, d.facts, d.figures, d.edits, p);
/** The parts of an event that a plan approval is about. */
export const planPart = (d: Doc) => JSON.stringify([d.date, d.venue, d.facts, d.figures, d.edits]);
export const rosterPart = (d: Doc) => JSON.stringify([planPart(d), d.roster, d.orders, d.site]);

export const dayNumber = (date: string) => Math.round(Date.parse(date) / 86400_000);
export const absolute = (date: string, slot: number) => dayNumber(date) * 96 + slot;
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * 86400_000).toISOString().slice(0, 10);
export const span = (x: { from: number; to: number }) => `${clock(x.from)} to ${clock(x.to)}`;
export const hours = (slots: number) => (slots / 4).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const dateText = (d: string) => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(d));
export const dateShort = (d: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d));
export const dayText = (d: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d));
export const stamp = (at: string, tz: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(at));
export const timeOf = (at: string, tz: string) => new Intl.DateTimeFormat("en-US", { timeStyle: "short", timeZone: tz }).format(new Date(at));
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
export const postName = (p: Plan, id: string) => (id === "break" ? "Break" : id === "relief" ? "Relief, ask the supervisor" : p.posts.find((x) => x.id === id)?.name ?? "Post");
export const shiftName = (p: Plan, s: Shift) => { const at = [...new Set(s.stays.map((x) => x.post))].filter((x) => x !== "break" && x !== "relief"); return at.map((x) => postName(p, x)).join(", then ") || "Relief"; };
/** The date and slot where the company is, right now. */
export function clockAt(tz: string, at = new Date()): { date: string; slot: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, slot: Math.floor((Number(p.hour) * 60 + Number(p.minute)) / 15) };
}
/** "Now" as a slot of an event's day. After midnight it goes on past 96. */
export const slotNow = (tz: string, date: string) => { const n = clockAt(tz); return absolute(n.date, n.slot) - absolute(date, 0); };
/** What a guard said yes or no to. A new roster that leaves their own shifts alone needs no new answer. */
export const answerKey = (f: { doc: Doc; plan: Plan }, guard: string) => JSON.stringify([f.doc.date, f.doc.site, shiftsOf(f, guard).map((s) => [s.from, s.to, s.stays.map((y) => [y.post, y.from, y.to])])]);
export const shiftsOf = (f: { doc: Doc; plan: Plan }, guard: string) => f.plan.shifts.filter((s) => f.doc.roster[s.id] === guard);

/** What a drawing shows at one moment: guards by place, people inside, and the line at each gate. */
export type Scene = { at: Record<string, number>; inside: number; lines: Record<string, number>; dot: number };
export function sceneOf(p: Plan, slot: number, { crowd, doors }: Pick<Event, "crowd" | "doors">): Scene {
  const k = Math.max(0, Math.min(p.to - p.from - 1, slot - p.from)), at: Record<string, number> = {}, lines: Record<string, number> = {};
  for (const x of p.posts) if (x.need[k]) at[x.at ?? ""] = (at[x.at ?? ""] ?? 0) + x.need[k];
  // The line in the middle of the 15 minutes. The gates count minutes from when the doors open.
  for (const g of p.gates) { const m = (p.from + k - doors) * 15 + 7; const n = m >= 0 && m < g.line.length ? Math.round(g.line[m]) : 0; if (n) lines[g.id] = n; }
  return { at, inside: Math.round(p.present[k]), lines, dot: Math.max(1, Math.round(crowd / 260)) };
}
export const slotText = (t: number) => `${clock(t)}${t >= 96 ? " (next day)" : ""}`;
