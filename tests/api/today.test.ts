import PDFDocument from "pdfkit";
import { afterEach, expect, test, vi } from "vitest";
import { seedSample } from "@/product/seed";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf, firstZone, today, zoneOf } from "@/server/zone";
import { newEvent, rates, sentEvent } from "./event";
import { type Person, signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const headers = (zone: string) => new Headers({ "x-time-zone": zone });
const move = async (p: Person, tz: string) => { const { company } = await p.ok("GET", "/api/company"); await p.ok("PUT", "/api/company", { tz, phone: "", rates, figures: company.figures }); };

// The day in UTC is one ahead in America and one behind in Tokyo.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "January 14, 2027"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "January 14, 2027"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "January 15, 2027"]])("%s at %s: a plan is approved on the company's day", async (tz, now, day) => {
  const p = await signUp(); await move(p, tz); const v = await newEvent(p, { tz });
  const { view } = await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" });
  // The database stamps an approval with its own clock, so the moment is set here.
  db().prepare("update approval set created_at = ? where id = ?").run(now, view.approved.id);
  for (const more of ["", `&approval=${view.approved.id}`]) {
    const text = vi.spyOn(PDFDocument.prototype, "text");
    expect((await p.get(`/api/events/${v.id}/file?as=proposal${more}`)).status).toBe(200);
    expect(text.mock.calls.map((c) => String(c[0])).find((x) => x.includes("approved by"))).toMatch(new RegExp(` on \\w+, ${day}\\.$`));
    text.mockRestore();
  }
});
test("the days of a link and of the trial, and the name of the export, go by the company's zone", async () => {
  const p = await signUp(), { guard } = await sentEvent(p, {}, false), ask = () => p.ok("POST", "/api/shares", { kind: "guard", id: guard.id, do: "make" }); await ask();
  db().prepare("update share set expires_at = '2099-01-15T01:00:00.000Z', opened_at = '2027-01-14T20:00:00.000Z'").run();
  for (const [tz, until, opened] of [["America/New_York", "2099-01-14", "2027-01-14"], ["Asia/Tokyo", "2099-01-15", "2027-01-15"]]) {
    await move(p, tz);
    expect((await ask()).link).toMatchObject({ until, opened });
    expect(dayOf({ id: p.ws }, "2099-01-15T01:00:00Z")).toBe(until);
    expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(`export-${today({ id: p.ws })}.zip`);
  }
});
test("a new company starts in the zone of the browser", async () => {
  const p = await signUp(), ws = { id: p.ws }; expect(zoneOf(ws)).toEqual({ zone: "America/New_York", known: false });
  firstZone(ws, headers("no zone")); expect(zoneOf(ws).known).toBe(false);
  firstZone(ws, headers("America/Denver")); expect(zoneOf(ws)).toEqual({ zone: "America/Denver", known: true });
  expect((await p.ok("GET", "/api/company")).company).toMatchObject({ tz: "America/Denver", phone: "", rates: null });
});
test.each(["America/Los_Angeles", "Asia/Tokyo"])("the sample is filled by the day in %s", async (tz) => {
  at("2027-01-15T01:00:00Z"); const p = await signUp(), ws = { id: p.ws, data: scoped(p.ws) }; firstZone(ws, headers(tz)); seedSample(ws);
  expect(zoneOf(ws).zone).toBe(tz);
  const { events } = await p.ok("GET", "/api/events"); expect(events.map((e: { date: string }) => e.date)).toContain(today(ws));
});
