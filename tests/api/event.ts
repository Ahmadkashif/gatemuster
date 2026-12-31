import type { Person } from "./helpers";
import { START } from "@/engine";

export const facts = { ...START, crowd: 600, doors: 70, start: 76, end: 86, place: "NY" as const };
/** A date far enough ahead that the clock does not matter. */
export const day = (plus = 0) => new Date(Date.now() + (20 + plus) * 86400_000).toISOString().slice(0, 10);
export const newEvent = async (p: Person, more = {}) => (await p.ok("POST", "/api/events", { name: "School sports day", date: day(), client: "Hill School", site: "Hill Road 2", tz: "America/New_York", facts, from: { shape: "hall" }, ...more })).view;
export const change = (p: Person, v: { id: string; version: number }, c: object) => p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "change", change: c }).then((r) => r.view);
export const rates = { pay: { guard: 2000, lead: 2500 }, bill: { guard: 3500, lead: 4500 }, onTop: 12, extras: [] };
export async function crew(p: Person, n = 30) { return (await p.ok("POST", "/api/guards", { guards: Array.from({ length: n }, (_, i) => ({ name: i ? `Guard ${i}` : "Ana Ruiz", email: i === 0 ? "ana@example.com" : "", lead: i % 5 === 0, trained: true })) })).guards; }
/** An event that is approved, won, staffed and sent. */
export async function sentEvent(p: Person, more = {}, email = true) {
  const guards = await crew(p); let v = await newEvent(p, more);
  v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" })).view;
  v = await change(p, v, { do: "info", name: v.doc.name, date: v.doc.date, client: v.doc.client, site: v.doc.site, status: "won" });
  v = await change(p, v, { do: "fill" });
  v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "send", email })).view;
  return { id: v.id as string, v, guards, guard: guards.find((g: { id: string; name: string }) => g.name === "Ana Ruiz") };
}
