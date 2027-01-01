import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { change, day, newEvent, sentEvent } from "./event";
import { join, type Person, signUp } from "./helpers";

const mark = (id: string) => (db().prepare("select finished_at v from event where id = ?").get(id) as { v: string | null }).v;
const remove = async (p: Person, id: string) => { const r = await p.call("DELETE", `/api/events/${id}`); return [r.status, r.status === 200 ? "" : (await r.json()).error]; };
const refused = (o: Person) => [403, `This event had an approved plan. Only an owner can remove it. Ask ${o.email.split("@")[0]}.`];

test("a member removes an event until its plan is approved, then only an owner does", async () => {
  const o = await signUp(), m = await join(o); expect(await remove(m, (await newEvent(m)).id)).toEqual([200, ""]);
  let v = await newEvent(m); v = (await m.ok("POST", `/api/events/${v.id}`, { base: v.version, ask: "approve" })).view; const at = mark(v.id); expect(at).not.toBeNull(); expect(await remove(m, v.id)).toEqual(refused(o));
  // the mark stays when the plan changes after the approval, or the event is lost
  for (const status of ["won", "lost", "bid"]) { v = await change(m, v, { do: "info", name: "Renamed", date: v.doc.date, client: v.doc.client, site: v.doc.site, status }); expect(await remove(m, v.id)).toEqual(refused(o)); }
  expect(mark(v.id)).toBe(at);
  const copy = (await m.ok("POST", "/api/events", { copy: v.id, date: day(3) })).view; expect(mark(copy.id)).toBeNull(); expect(await remove(m, copy.id)).toEqual([200, ""]); // a copy starts without approvals
  const stranger = await signUp(); expect((await remove(stranger, v.id))[0]).toBe(404);
  expect(await remove(o, v.id)).toEqual([200, ""]); expect(db().prepare("select count(*) n from approval where event_id = ?").get(v.id)).toEqual({ n: 0 });
});

test("a sent roster needs an owner too, and the upgrade marks older events", async () => {
  const o = await signUp(), m = await join(o), sent = await sentEvent(o), plain = await newEvent(o, { name: "Not approved" }); expect(await remove(m, sent.id)).toEqual(refused(o));
  db().exec("drop trigger event_finished; alter table event drop column finished_at"); db().exec(readFileSync("migrations/0101_finished.sql", "utf8"));
  const first = db().prepare("select min(created_at) v from approval where event_id = ?").get(sent.id) as { v: string }; expect([mark(sent.id), mark(plain.id)]).toEqual([first.v, null]);
  expect(await remove(m, sent.id)).toEqual(refused(o)); expect(await remove(m, plain.id)).toEqual([200, ""]); expect(await remove(o, sent.id)).toEqual([200, ""]);
});
