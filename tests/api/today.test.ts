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
  at(now); const p = await signUp(); await move(p, tz); const v = await newEvent(p, { tz });
  const { view } = await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" });
  // First with the saved day, then as an approval from before we saved it, which has only its moment.
  for (const older of [false, true]) for (const more of ["", `&approval=${view.approved.id}`]) {
    if (older) db().prepare("update approval set day = null, created_at = ? where id = ?").run(now, view.approved.id);
    const text = vi.spyOn(PDFDocument.prototype, "text");
    expect((await p.get(`/api/events/${v.id}/file?as=proposal${more}`)).status).toBe(200);
    expect(text.mock.calls.map((c) => String(c[0])).find((x) => x.includes("approved by"))).toMatch(new RegExp(` on \\w+, ${day}\\.$`));
    text.mockRestore();
  }
});
test("a new time zone leaves the day of an approval and of a sent roster alone", async () => {
  at("2027-01-15T01:00:00Z"); const p = await signUp(), other = await signUp(), ids: string[] = [], view = async (id: string) => (await p.ok("GET", `/api/events/${id}`)).view;
  await move(p, "America/New_York"); // the proposal needs the rates
  const { id } = await sentEvent(p, {}, false), theirs = await sentEvent(other, {}, false);
  for (const e of [id, theirs.id]) db().prepare("update approval set day = null, created_at = '2027-01-15T01:00:00.000Z' where event_id = ?").run(e); // from before we saved the day
  const approve = async () => { const v = await newEvent(p); ids.push(v.id); return (await p.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" })).view.approved.on; };
  expect(await approve()).toBe("2027-01-14");
  const days = async () => { const v = await view(id); return [v.approved.on, v.sent.on, (await view(ids[0])).approved.on]; }, same = ["2027-01-14", "2027-01-14", "2027-01-14"], empty = (e: string) => (db().prepare("select count(*) n from approval where event_id = ? and day is null").get(e) as { n: number }).n;
  expect(await days()).toEqual(same); await move(p, "America/New_York"); expect(empty(id)).toBe(2); // the same zone again
  for (const tz of ["Asia/Tokyo", "America/Los_Angeles", "Asia/Tokyo"]) { await move(p, tz); expect(await days()).toEqual(same); }
  expect([empty(id), empty(theirs.id)]).toEqual([0, 2]);
  const text = vi.spyOn(PDFDocument.prototype, "text"); expect((await p.get(`/api/events/${id}/file?as=proposal`)).status).toBe(200);
  expect(text.mock.calls.map((c) => String(c[0])).find((x) => x.includes("approved by"))).toMatch(/ on Thursday, January 14, 2027\.$/);
  expect(await approve()).toBe("2027-01-15"); // the next one goes by the new zone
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
