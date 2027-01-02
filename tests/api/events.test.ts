import PDFDocument from "pdfkit";
import { expect, test, vi } from "vitest";
import { FIGURES, plan, VENUES } from "@/engine";
import { guardShifts, listEvents } from "@/product/events";
import { trainedOnDuty, warnings } from "@/product/roster";
import type { EventView, Guard } from "@/product/view";
import { planOf } from "@/product/view";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { today } from "@/server/zone";
import { change, crew, day, facts, newEvent, rates, sentEvent } from "./event";
import { Browser, lastMail, type Person, signUp, upload } from "./helpers";

const ask = (p: Person, v: EventView, a: object) => p.post(`/api/events/${v.id}`, { base: v.version, ...a });
const png = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));

test("an event is planned from its venue and its crowd, and every change can be undone", async () => {
  const p = await signUp(); let v: EventView = await newEvent(p);
  const before = planOf(v.doc);
  expect(before.trained).toBe(3);
  v = await change(p, v, { do: "facts", facts: { ...facts, crowd: 1200 } });
  expect(planOf(v.doc).trained).toBe(5);
  expect(v.undo).toBe("Crowd 600 to 1,200");
  v = await change(p, v, { do: "venue", venue: { ...v.doc.venue, doors: [...v.doc.venue.doors, { id: "side", name: "Side gate", kind: "gate", x: 40, y: 60, lanes: 3, share: 50 }] } });
  expect(planOf(v.doc).gates).toHaveLength(2);
  for (let i = 0; i < 2; i++) v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "undo" })).view;
  expect(planOf(v.doc)).toEqual(before);
  expect((await ask(p, v, { ask: "undo" })).status).toBe(409);
});
test("two people can't overwrite each other's change", async () => {
  const p = await signUp(), v = await newEvent(p);
  await change(p, v, { do: "facts", facts: { ...facts, crowd: 700 } });
  const res = await ask(p, v, { ask: "change", change: { do: "facts", facts } });
  expect([res.status, (await res.json()).code]).toEqual([409, "changed"]);
});
test("a number below a rule needs a reason, and the record keeps name and reason", async () => {
  const p = await signUp(); let v = await newEvent(p);
  for (const id of [...planOf(v.doc).posts.filter((x) => x.watches).map((x) => x.id), "rule:trained"]) v = await change(p, v, { do: "edit", edit: { post: id, from: 60, to: 100, count: 0 } });
  const no = await ask(p, v, { ask: "approve" });
  expect([no.status, (await no.json()).code]).toEqual([400, "needs_reason"]);
  v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve", reason: "The fire marshal lowered it by letter" })).view;
  expect(v.approved).toMatchObject({ number: 1, by: expect.any(String), reason: "The fire marshal lowered it by letter" });
  expect(v.approved!.findings.some((f: { kind: string }) => f.kind === "rule")).toBe(true);
  expect(v.same).toBe(true);
  expect((await change(p, v, { do: "facts", facts: { ...facts, crowd: 700 } })).same).toBe(false);
});
test("a roster is suggested without double bookings, and warnings are said", async () => {
  const p = await signUp(); await crew(p); let a = await newEvent(p); a = await change(p, a, { do: "fill" });
  const guards: Guard[] = (await p.ok("GET", "/api/guards")).guards, open = planOf(a.doc);
  expect(warnings(a.doc, open, guards, [])).toEqual([]);
  expect(Math.min(...trainedOnDuty(a.doc, open, guards).slice(2, 18))).toBeGreaterThanOrEqual(open.trained);
  // The same evening elsewhere: only people who are still free are suggested.
  let b = await newEvent(p, { name: "Second" }); b = await change(p, b, { do: "fill" });
  const first = new Set(Object.values(a.doc.roster));
  expect(Object.values(b.doc.roster).some((g) => first.has(g as string))).toBe(false);
  // By hand it can be done, with a warning. The guard has two shifts at once, and is no supervisor.
  const s = open.shifts.filter((x) => x.role === "lead")[0], g = guards.find((x) => !x.lead && first.has(x.id))!;
  a = await change(p, a, { do: "assign", shift: s.id, guard: g.id });
  const texts = warnings(a.doc, planOf(a.doc), guards, []).map((w) => w.text).join(" ");
  expect(texts).toMatch(/already on another shift/); expect(texts).toMatch(/not marked as a supervisor/);
});
test("when the plan changes, people keep a shift with the same hours and the others are named", async () => {
  const p = await signUp(); await crew(p); let v: EventView = await newEvent(p); v = await change(p, v, { do: "fill" });
  const had = new Set(Object.values(v.doc.roster));
  v = await change(p, v, { do: "facts", facts: { ...facts, end: 92 } });
  const now = new Set(Object.values(v.doc.roster));
  expect(v.doc.loose.length).toBeGreaterThan(0);
  expect(new Set([...now, ...v.doc.loose])).toEqual(had);
});
test("the roster can only be sent when the plan is approved and the job is won", async () => {
  const p = await signUp(); await crew(p); let v = await newEvent(p); v = await change(p, v, { do: "fill" });
  expect((await ask(p, v, { ask: "send" })).status).toBe(409);
  v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" })).view;
  expect((await ask(p, v, { ask: "send" })).status).toBe(409);
});
test("a guard gets a message and sees only their own shifts, without names, pay or price", async () => {
  const p = await signUp(), { guard, v, id } = await sentEvent(p);
  expect(lastMail("ana@example.com")!.body).toMatch(/Your shift is .* at Hill Road 2[^]*\/s\/[\w-]{22}/);
  const mine = guardShifts({ data: scoped(p.ws) }, guard.id, {});
  expect(mine).toHaveLength(Object.values(v.doc.roster).filter((g) => g === guard.id).length);
  expect(JSON.stringify(mine)).not.toMatch(/Guard \d|pay|bill|cents/);
  await change(p, v, { do: "info", name: v.doc.name, date: v.doc.date, client: "", site: v.doc.site, status: "lost" });
  expect(guardShifts({ data: scoped(p.ws) }, guard.id, {})).toEqual([]);
  expect(id).toBeTruthy();
});
test("check-in opens before the event, is kept with name and time, and a wrong line is struck out", async () => {
  const p = await signUp(), { id, v } = await sentEvent(p), shift = planOf(v.doc).shifts[0].id;
  expect((await p.post(`/api/events/${id}/night`, { kind: "in", shift })).status).toBe(409);
  // The event is now.
  const a = db().prepare("select id, state from approval where event_id = ? and kind = 'roster'").get(id) as { id: string; state: string }, f = JSON.parse(a.state);
  f.doc.date = today({ id: p.ws }); f.plan.from = -100; f.plan.to = 200;
  db().prepare("update approval set state = ? where id = ?").run(JSON.stringify(f), a.id);
  await p.ok("POST", `/api/events/${id}/night`, { kind: "in", shift });
  await p.ok("POST", `/api/events/${id}/night`, { kind: "move", shift, post: "gate:front", text: "Line is long" });
  const { lines } = await p.ok("POST", `/api/events/${id}/night`, { kind: "note", text: "Lost child found at 7:10" });
  expect(lines.map((l: { kind: string }) => l.kind)).toEqual(["in", "move", "note"]);
  expect(lines[0]).toMatchObject({ by: p.email.split("@")[0], at: expect.stringMatching(/^\d{4}-/) });
  const after = (await p.ok("POST", `/api/events/${id}/night`, { kind: "strike", line: lines[1].id })).lines;
  expect(after).toHaveLength(3); expect(after[1].struck).toBeTruthy();
  expect((await p.post(`/api/events/${id}/night`, { kind: "in", shift: "guard-999" })).status).toBe(404);
});
test("files: the client's proposal has no pay, cost or margin, and needs rates", async () => {
  const p = await signUp(); let v = await newEvent(p); const file = (as: string) => p.get(`/api/events/${v.id}/file?as=${as}`);
  expect((await file("proposal")).status).toBe(409);
  v = await change(p, v, { do: "rates", rates });
  for (const as of ["proposal", "crew"]) { const r = await file(as); expect([r.status, r.headers.get("content-type")]).toEqual([200, "application/pdf"]); expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(8000); }
  expect(await (await file("posts")).text()).not.toMatch(/pay|cost|margin/i);
  const bid = await (await file("bid")).text(); expect(bid).toMatch(/Pay rate,Cost/); expect(bid).toMatch(/Total/);
  expect(await (await file("roster")).text()).toMatch(/Open/);
});
test("bad facts are refused in plain words", async () => {
  const p = await signUp(), v = await newEvent(p), say = async (c: object) => { const r = await ask(p, v, { ask: "change", change: c }); return [r.status, (await r.json()).error]; };
  expect((await say({ do: "facts", facts: { ...facts, start: 60 } }))[1]).toMatch(/can't start before the doors open/);
  expect((await say({ do: "venue", venue: { ...VENUES.hall, doors: [] } }))[1]).toMatch(/needs a gate/);
  expect((await say({ do: "venue", venue: { ...VENUES.hall, areas: [] } }))[1]).toMatch(/area for the crowd/);
  expect((await say({ do: "figures", figures: { ...FIGURES, longest: 16 } }))[1]).toMatch(/longest shift/);
});
test("a floor plan must be a picture of this workspace", async () => {
  const p = await signUp(), q = await signUp(), v = await newEvent(p), venue = (picture: string) => ({ do: "venue", venue: { ...VENUES.hall, picture } });
  const id = async (who: Person, f: FormData) => (await who.ok("POST", "/api/files", f)).file.id;
  expect((await ask(p, v, { ask: "change", change: venue(await id(q, upload("a.png", png))) })).status).toBe(404);
  expect((await ask(p, v, { ask: "change", change: venue(await id(p, upload("a.csv", "a,b"))) })).status).toBe(415);
  await change(p, v, venue(await id(p, upload("a.png", png))));
});
test("a deleted guard leaves coming events, and undo does not bring them back", async () => {
  const p = await signUp(), { id, guard, v } = await sentEvent(p);
  await p.ok("DELETE", `/api/guards/${guard.id}`);
  let now: EventView = (await p.ok("GET", `/api/events/${id}`)).view;
  expect(Object.values(now.doc.roster)).not.toContain(guard.id);
  now = (await p.ok("POST", `/api/events/${id}`, { base: now.version, ask: "undo" })).view;
  expect(Object.values(now.doc.roster)).not.toContain(guard.id);
  expect(v.sent!.number).toBe(1);
});
test("an event can be copied to another day, and the plan's limit on events holds", async () => {
  const p = await signUp(), v = await newEvent(p); await p.ok("POST", "/api/events", { copy: v.id, date: day(3) });
  expect(listEvents({ data: scoped(p.ws) }).map((e) => [e.date, e.approved])).toEqual([[day(), false], [day(3), false]]);
  for (let i = 0; i < 8; i++) await p.ok("POST", "/api/events", { copy: v.id, date: day(4) });
  expect((await p.post("/api/events", { copy: v.id, date: day(4) })).status).toBe(402);
});
test("the sample is complete: events in every state, a night record, and files", async () => {
  const b = new Browser(); await b.ok("POST", "/api/sample");
  const { events } = await b.ok("GET", "/api/events");
  expect(events).toHaveLength(6); expect(new Set(events.map((e: { status: string }) => e.status))).toEqual(new Set(["won", "bid"]));
  expect(events.find((e: { name: string }) => e.name.startsWith("State")).bad).toBeGreaterThan(0);
  expect((await b.ok("GET", `/api/events/${events[0].id}/night`)).lines.length).toBeGreaterThan(20);
  for (const as of ["proposal", "crew"]) expect((await b.get(`/api/events/${events[3].id}/file?as=${as}`)).status).toBe(200);
});
test("the plan is the same on the server and in the browser", async () => {
  const p = await signUp(), v = await newEvent(p);
  expect(planOf(v.doc)).toEqual(plan(v.doc.venue, v.doc.facts, v.doc.figures, v.doc.edits));
});

test("the client's PDF leaves out a parking lot that nobody watches, and says nothing to \"you\"", async () => {
  const p = await signUp(); let v: EventView = await newEvent(p, { from: { shape: "street" } });
  v = await change(p, v, { do: "rates", rates });
  const plan = planOf(v.doc), printed = async (more = "") => { const text = vi.spyOn(PDFDocument.prototype, "text"); expect((await p.get(`/api/events/${v.id}/file?as=proposal${more}`)).status).toBe(200); const all = text.mock.calls.map((c) => String(c[0])); text.mockRestore(); return all; };
  expect(await printed()).toContain("2 for each parking area.");
  v = await change(p, v, { do: "edit", edit: { post: "parking:lot", from: plan.from, to: plan.to, count: 0 } });
  v = (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve", reason: "Church volunteers run the parking lot." })).view;
  for (const more of ["", `&approval=${v.approved!.id}`]) { const all = await printed(more); expect(all.join("\n")).not.toMatch(/for each parking area|by you\b|volunteers/); }
});
