import { db } from "../server/db.ts";
import { sendMail } from "../server/email.ts";
import { notFound, Oops } from "../server/errors.ts";
import { getFile } from "../server/files.ts";
import { assertRoom } from "../server/plans.ts";
import { makeShare } from "../server/share.ts";
import type { Workspace } from "../server/workspace.ts";
import { today } from "../server/zone.ts";
import { type Edit, type Plan, type Venue, VENUES } from "../engine/index.ts";
import { readCompany, readGuards, saveCompany, toGuard } from "./company.ts";
import { assertCanDelete } from "./finished.ts";
import { carry, fill, messageFor, warnings } from "./roster.ts";
import { absolute, addDays, answerKey, type Approval, type Busy, type Change, clockAt, dateText, type Doc, type EventView, findingsOf, type Frozen, type Guard, type NightLine, planOf, planPart, postName, rosterPart, shiftsOf, span } from "./shapes.ts";
import type { NewEvent, NightShape } from "./shapes.ts";
import type { z } from "zod";

type Ws = Workspace;
type Data = Pick<Ws, "data">;
export type EventRow = { id: string; name: string; date: string; status: string; version: number; doc: string; finished_at: string | null; created_at: string };
type StepRow = { id: string; version: number; label: string; by_name: string; doc: string | null; undone: number; created_at: string };
export type ApprovalRow = { id: string; event_id: string; kind: "plan" | "roster"; number: number; by_name: string; reason: string; findings: string; state: string; day: string | null; created_at: string };
type NightRow = { id: string; kind: NightLine["kind"]; shift: string | null; post: string | null; text: string; by_name: string; struck: string | null; created_at: string };

/** An approval from before we saved the day shows the day in the company's zone. */
export const toApproval = (ws: Data, a: ApprovalRow): Approval => ({ id: a.id, kind: a.kind, number: a.number, by: a.by_name, on: a.day ?? clockAt(readCompany(ws).tz, new Date(a.created_at)).date, reason: a.reason, findings: JSON.parse(a.findings) });
export const lastApproval = (ws: Data, event_id: string, kind: "plan" | "roster") => ws.data.list<ApprovalRow>("approval", { where: { event_id, kind }, order: "number", desc: true, limit: 1 })[0];
const WHAT = "That event";

const plans = new Map<string, Plan>();
/** planOf keeps one plan. The server looks at many events in a row. */
export function planFor(d: Doc): Plan {
  const key = planPart(d); let p = plans.get(key);
  if (!p) { p = planOf(d); if (plans.size > 300) plans.delete(plans.keys().next().value!); plans.set(key, p); }
  return p;
}

export function readEvent(ws: Data, id: string): EventView {
  const row = ws.data.get<EventRow>("event", id, WHAT), doc = JSON.parse(row.doc) as Doc;
  const plan = lastApproval(ws, id, "plan"), sent = lastApproval(ws, id, "roster");
  const steps = ws.data.list<StepRow>("event_step", { where: { event_id: id }, order: "version", desc: true, limit: 60 });
  return {
    id, version: row.version, doc,
    approved: plan ? toApproval(ws, plan) : null, same: !!plan && planPart((JSON.parse(plan.state) as Frozen).doc) === planPart(doc),
    sent: sent ? toApproval(ws, sent) : null, sentSame: !!sent && rosterPart((JSON.parse(sent.state) as Frozen).doc) === rosterPart(doc),
    undo: steps.find((s) => !s.undone && s.doc)?.label ?? null, steps: steps.map((s) => ({ label: s.label, by: s.by_name, at: s.created_at, undone: !!s.undone })), tz: readCompany(ws).tz,
  };
}
export type EventLine = { id: string; name: string; date: string; client: string; status: Doc["status"]; crowd: number; peak: number; paid: number; open: number; bad: number; approved: boolean; same: boolean; sent: boolean; finished_at: string | null };
export function listEvents(ws: Data): EventLine[] {
  return ws.data.list<EventRow>("event", { order: "date" }).map((r) => {
    const v = readEvent(ws, r.id), p = planFor(v.doc);
    return { id: r.id, name: r.name, date: r.date, client: v.doc.client, status: v.doc.status, crowd: v.doc.facts.crowd, peak: p.peak, paid: p.paid, open: p.shifts.filter((s) => !v.doc.roster[s.id]).length, bad: findingsOf(v.doc, p).length, approved: !!v.approved, same: v.same, sent: v.sentSame, finished_at: r.finished_at };
  });
}
/** Hours that people already work at other events on the days around this one. */
export function busyAround(ws: Data, id: string, date: string): Busy[] {
  return ws.data.list<EventRow>("event").filter((r) => r.id !== id && r.status !== "lost" && r.date >= addDays(date, -1) && r.date <= addDays(date, 1)).flatMap((r) => {
    const d = JSON.parse(r.doc) as Doc;
    return planFor(d).shifts.filter((s) => d.roster[s.id]).map((s) => ({ guard: d.roster[s.id], event: d.name, from: absolute(d.date, s.from), to: absolute(d.date, s.to) }));
  });
}

export function addEvent(ws: Ws, given: z.infer<typeof NewEvent>): EventView {
  assertRoom(ws.id, "events");
  const company = readCompany(ws);
  if (!company.made) saveCompany(ws, { ...company, tz: given.tz ?? company.tz }, true);
  const venue: Venue = "shape" in given.from ? VENUES[given.from.shape] : JSON.parse(ws.data.get<{ venue: string }>("venue", given.from.venue, "That venue").venue);
  const doc: Doc = { name: given.name, date: given.date, client: given.client, site: given.site, status: "bid", venue, facts: given.facts, figures: company.figures, edits: [], rates: company.rates, orders: {}, roster: {}, loose: [] };
  const row = ws.data.insert<EventRow>("event", { name: doc.name, date: doc.date, doc });
  ws.record("event.added", doc.name);
  return readEvent(ws, row.id);
}
/** The same venue, facts, changes and orders on another day. Nobody is on its roster, and nothing is approved. */
export function copyEvent(ws: Ws, id: string, date: string): EventView {
  assertRoom(ws.id, "events");
  const { doc } = readEvent(ws, id), next: Doc = { ...doc, date, status: "bid", roster: {}, loose: [] };
  const row = ws.data.insert<EventRow>("event", { name: next.name, date, doc: next });
  ws.record("event.copied", next.name);
  return readEvent(ws, row.id);
}
export function removeEvent(ws: Ws, id: string) {
  const row = ws.data.get<EventRow>("event", id, WHAT);
  assertCanDelete(ws, row, "This event had an approved plan.", "remove it");
  ws.data.remove("event", row.id);
  ws.record("event.removed", row.name);
}

function open(ws: Ws, id: string, base: number): EventView {
  const v = readEvent(ws, id);
  if (v.version !== base) throw new Oops(409, "Somebody else changed this event a moment ago. Here is the newest version. Please look, then make your change again.", "changed");
  return v;
}
function store(ws: Ws, v: EventView, doc: Doc, label: string) {
  if (doc.date !== v.doc.date && doc.status !== "lost" && v.doc.date < addDays(clockAt("UTC").date, -1)) assertRoom(ws.id, "events");
  ws.data.update("event", v.id, { name: doc.name, date: doc.date, status: doc.status, version: v.version + 1, doc });
  ws.data.insert("event_step", { event_id: v.id, version: v.version + 1, label, by_name: ws.userName, doc: v.doc });
  // Undo goes back 20 steps. Older ones keep their label only.
  db().prepare("update event_step set doc = null where event_id = ? and workspace_id = ? and version <= ?").run(v.id, ws.id, v.version - 19);
  ws.record("event.changed", `${doc.name}: ${label}`);
}

export function changeEvent(ws: Ws, id: string, base: number, c: Change): EventView {
  return db().transaction(() => {
    const v = open(ws, id, base), old = v.doc, was = planFor(old), n = (x: number) => x.toLocaleString("en-US");
    let doc: Doc = old, label = "";
    switch (c.do) {
      case "info": { const { do: _, ...info } = c; doc = { ...old, ...info }; label = info.status !== old.status ? ({ bid: "Back to a bid", won: "Won the job", lost: "Lost the job" })[info.status] : info.date !== old.date ? `Moved to ${dateText(info.date)}` : "Changed the details"; break; }
      case "facts": doc = { ...old, facts: c.facts }; label = c.facts.crowd !== old.facts.crowd ? `Crowd ${n(old.facts.crowd)} to ${n(c.facts.crowd)}` : "Changed the event's facts"; break;
      case "venue": {
        if (c.venue.picture) { const f = getFile(ws.id, c.venue.picture); if (!f.type.startsWith("image/")) throw new Oops(415, "The floor plan must be a picture: PNG, JPEG or WebP."); }
        const ids = new Set([...c.venue.areas, ...c.venue.doors].map((x) => x.id));
        // A change to a post goes when its place goes. A post of the planner's own stays and loses its place.
        const edits = old.edits.flatMap((e): Edit[] => ("own" in e ? [{ ...e, at: e.at && ids.has(e.at) ? e.at : null }] : /^(gate|exit|bar|stage|backstage|parking|walk):/.test(e.post) && !ids.has(e.post.split(":")[1]) ? [] : [e]));
        doc = { ...old, venue: c.venue, edits }; label = "Changed the venue"; break;
      }
      case "figures": doc = { ...old, figures: c.figures }; label = "Changed the planning figures"; break;
      case "rates": doc = { ...old, rates: c.rates }; label = "Changed the rates"; break;
      case "edit": {
        const e = c.edit;
        if ("own" in e) { doc = { ...old, edits: [...old.edits.filter((x) => !("own" in x && x.own === e.own)), e] }; label = `Post of your own: ${e.name}, ${e.count} from ${span(e)}`; }
        else {
          const post = was.posts.find((p) => p.id === e.post);
          if (!post) throw notFound("That post");
          doc = { ...old, edits: [...old.edits, { ...e, by: ws.userName }] }; label = `${post.name}: ${e.count} from ${span(e)}`;
        }
        if (doc.edits.length > 200) throw new Oops(400, "This event has too many changes. Let some posts go back to the plan first.");
        break;
      }
      case "unedit": doc = { ...old, edits: old.edits.filter((e) => ("post" in e ? e.post !== c.post : `own:${e.own}` !== c.post)) }; label = `${postName(was, c.post)}: ${c.post.startsWith("own:") ? "removed" : "back to the plan"}`; break;
      case "order": { const { [c.post]: _, ...rest } = old.orders; doc = { ...old, orders: c.text ? { ...rest, [c.post]: c.text } : rest }; label = `Orders for ${postName(was, c.post)}`; break; }
      case "assign": {
        const s = was.shifts.find((x) => x.id === c.shift); if (!s) throw notFound("That shift");
        const { [c.shift]: _, ...rest } = old.roster;
        if (c.guard) { const g = toGuard(ws.data.get("guard", c.guard, "That guard")); doc = { ...old, roster: { ...rest, [c.shift]: g.id }, loose: old.loose.filter((x) => x !== g.id) }; label = `${g.name} works ${span(s)}`; }
        else { doc = { ...old, roster: rest }; label = `Shift ${span(s)} is open`; }
        break;
      }
      case "fill": {
        const roster = fill(old, was, readGuards(ws), busyAround(ws, id, old.date)), more = Object.keys(roster).length - Object.keys(old.roster).length;
        if (!more) throw new Oops(409, "Nobody else on your list is free and qualified for the open shifts.");
        doc = { ...old, roster, loose: old.loose.filter((x) => !Object.values(roster).includes(x)) }; label = `Suggested people for ${more} ${more === 1 ? "shift" : "shifts"}`; break;
      }
      case "clear": doc = { ...old, roster: {}, loose: [] }; label = "Cleared the roster"; break;
    }
    if (planPart(doc) !== planPart(old)) {
      const now = planFor(doc), { roster, lost } = carry(was, now, old.roster);
      doc = { ...doc, roster, loose: [...new Set([...old.loose, ...lost])].filter((g) => !Object.values(roster).includes(g)) };
    }
    if (JSON.stringify(doc) === JSON.stringify(old)) return v;
    store(ws, v, doc, label);
    return readEvent(ws, id);
  })();
}
export function undoEvent(ws: Ws, id: string, base: number): EventView {
  return db().transaction(() => {
    const v = open(ws, id, base), step = ws.data.list<StepRow>("event_step", { where: { event_id: id }, order: "version", desc: true }).find((s) => !s.undone && s.doc);
    if (!step) throw new Oops(409, "There is nothing to undo.");
    const doc = JSON.parse(step.doc!) as Doc, here = new Set(readGuards(ws).map((g) => g.id));
    // Someone who was deleted since then stays deleted.
    doc.roster = Object.fromEntries(Object.entries(doc.roster).filter(([, g]) => here.has(g))); doc.loose = doc.loose.filter((g) => here.has(g));
    ws.data.update("event_step", step.id, { undone: 1 });
    ws.data.update("event", id, { name: doc.name, date: doc.date, status: doc.status, version: v.version + 1, doc });
    ws.record("event.undone", `${doc.name}: ${step.label}`);
    return readEvent(ws, id);
  })();
}

const people = (ws: Data, d: Doc) => { const all = readGuards(ws); return Object.fromEntries(Object.values(d.roster).map((id) => [id, all.find((g) => g.id === id)?.name ?? "Removed"])); };
export function approvePlan(ws: Ws, id: string, base: number, reason: string): EventView {
  return db().transaction(() => {
    const v = open(ws, id, base), plan = planFor(v.doc), found = findingsOf(v.doc, plan);
    if (v.same) throw new Oops(409, "This plan is approved already.");
    if (found.length && !reason) throw new Oops(400, "This plan is below a rule or a planning figure. Write down why you approve it, or change it first.", "needs_reason");
    const number = (v.approved?.number ?? 0) + 1;
    ws.data.insert("approval", { event_id: id, kind: "plan", number, day: today(ws), by_name: ws.userName, reason: found.length ? reason : "", findings: found, state: { doc: v.doc, plan, people: {} } satisfies Frozen });
    ws.record("plan.approved", `${v.doc.name}, plan ${number}`, undefined, found.length ? reason : undefined);
    return readEvent(ws, id);
  })();
}
/** Gives the guards their shifts: on their own pages, and by email if asked. */
export async function sendRoster(ws: Ws, id: string, base: number, reason: string, email: boolean): Promise<EventView> {
  const { v, plan, before, number } = db().transaction(() => {
    const v = open(ws, id, base), plan = planFor(v.doc), d = v.doc;
    if (!v.same) throw new Oops(409, "Approve the plan first. Guards should only get posts that somebody has approved.");
    if (d.status !== "won") throw new Oops(409, "Mark the job as won first. Then you can send the roster.");
    if (v.sentSame) throw new Oops(409, "The guards have this roster already.");
    if (!Object.keys(d.roster).length) throw new Oops(400, "Nobody is on the roster yet.");
    const found = warnings(d, plan, readGuards(ws), busyAround(ws, id, d.date)).map((w) => ({ kind: "figure" as const, text: w.text }));
    if (found.length && !reason) throw new Oops(400, "The roster still has a warning. Write down why you send it, or fix it first.", "needs_reason");
    const old = lastApproval(ws, id, "roster"), number = (old?.number ?? 0) + 1;
    ws.data.insert("approval", { event_id: id, kind: "roster", number, day: today(ws), by_name: ws.userName, reason: found.length ? reason : "", findings: found, state: { doc: d, plan, people: people(ws, d) } satisfies Frozen });
    ws.record("roster.sent", `${d.name}, roster ${number}`, undefined, found.length ? reason : undefined);
    return { v, plan, before: old ? JSON.parse(old.state) as Frozen : null, number };
  })();
  if (email && !ws.sample) for (const g of readGuards(ws)) {
    if (!g.email) continue;
    const now = shiftsOf({ doc: v.doc, plan }, g.id), had = before ? shiftsOf(before, g.id) : [];
    const text = (f: { doc: Doc; plan: Plan }, all: typeof now) => all.map((s) => messageFor(ws.name, f.doc, f.plan, s, dateText(f.doc.date))).join("\n");
    if (now.length && (!before || text({ doc: v.doc, plan }, now) !== text(before, had))) await sendMail({ to: g.email, subject: `${number > 1 ? "Changed: " : ""}your shift at ${v.doc.name}, ${dateText(v.doc.date)}`, text: `${text({ doc: v.doc, plan }, now)}\n\nYour page, where you say if you can come: ${makeShare(ws, "guard", g.id, { days: 120 }).url}` });
    else if (!now.length && had.length) await sendMail({ to: g.email, subject: `Changed: you are off ${v.doc.name}, ${dateText(v.doc.date)}`, text: `${ws.name}: you are no longer on the roster for ${v.doc.name} on ${dateText(v.doc.date)}. Questions? Call your manager.` });
  }
  return readEvent(ws, id);
}

/** What the crew works from on the day: the last roster that was sent. */
export function nightOf(ws: Data, id: string): { sent: Approval; frozen: Frozen; lines: NightLine[] } | null {
  const a = lastApproval(ws, id, "roster");
  return a ? { sent: toApproval(ws, a), frozen: JSON.parse(a.state), lines: ws.data.list<NightRow>("night", { where: { event_id: id }, limit: 5000 }).map((r) => ({ id: r.id, kind: r.kind, shift: r.shift, post: r.post, text: r.text, by: r.by_name, struck: r.struck, at: r.created_at })) } : null;
}
export function addNight(ws: Ws, id: string, given: z.infer<typeof NightShape>) {
  const row = ws.data.get<EventRow>("event", id, WHAT), night = nightOf(ws, id);
  if (!night) throw new Oops(409, "Send the roster first. Then you can check people in.");
  if (given.kind === "strike") {
    const line = ws.data.get<NightRow & { event_id: string }>("night", given.line, "That line");
    if (line.event_id !== id) throw notFound("That line");
    ws.data.update("night", line.id, { struck: ws.userName });
    ws.record("night.struck", row.name, line.text || line.kind);
  } else {
    // Six hours before the first shift is soon enough, and a day after the last one is late enough.
    const tz = readCompany(ws).tz, { date, slot } = clockAt(tz), now = absolute(date, slot) - absolute(night.frozen.doc.date, 0);
    if (given.kind !== "note" && now < night.frozen.plan.from - 24) throw new Oops(409, "It is too early to check people in. This opens 6 hours before the first shift.");
    if (given.kind !== "note" && now > night.frozen.plan.to + 96) throw new Oops(409, "This event is over. You can still add a note.");
    if (given.kind !== "note" && !night.frozen.plan.shifts.some((s) => s.id === given.shift)) throw notFound("That shift");
    if (given.kind === "move" && !night.frozen.plan.posts.some((p) => p.id === given.post)) throw notFound("That post");
    ws.data.insert("night", { event_id: id, kind: given.kind, shift: given.kind === "note" ? null : given.shift, post: given.kind === "move" ? given.post : null, text: given.text, by_name: ws.userName });
    ws.record(`night.${given.kind}`, row.name, undefined, given.text || undefined);
  }
  return nightOf(ws, id)!;
}

export type GuardShift = { event: string; name: string; date: string; site: string; from: number; to: number; stays: { post: string; name: string; from: number; to: number; order: string }[]; venue: Venue; answer: boolean | null };
/** What one guard sees by link: their own shifts from yesterday on, from rosters that were sent. No other names, no pay, no price. */
export function guardShifts(ws: Data, id: string, answers: Guard["answers"]): GuardShift[] {
  const from = addDays(clockAt(readCompany(ws).tz).date, -1);
  return ws.data.list<EventRow>("event", { order: "date" }).filter((e) => e.date >= from && e.status === "won").flatMap((e) => {
    const a = lastApproval(ws, e.id, "roster"); if (!a) return [];
    const f = JSON.parse(a.state) as Frozen, said = answers[e.id];
    return shiftsOf(f, id).map((s): GuardShift => ({ event: e.id, name: f.doc.name, date: f.doc.date, site: f.doc.site, from: s.from, to: s.to, venue: { ...f.doc.venue, picture: null }, answer: said?.key === answerKey(f, id) ? said.ok : null, stays: s.stays.map((y) => ({ ...y, name: postName(f.plan, y.post), order: f.doc.orders[y.post] ?? "" })) }));
  });
}
export function removeGuard(ws: Ws, id: string) {
  const today = clockAt(readCompany(ws).tz).date, g = ws.data.get<{ name: string }>("guard", id, "That guard");
  db().transaction(() => {
    // Their open shifts in coming events are free again. What was approved or sent keeps the name.
    for (const e of ws.data.list<EventRow>("event")) {
      const d = JSON.parse(e.doc) as Doc;
      if (e.date >= today && (Object.values(d.roster).includes(id) || d.loose.includes(id))) ws.data.update("event", e.id, { version: e.version + 1, doc: { ...d, roster: Object.fromEntries(Object.entries(d.roster).filter(([, x]) => x !== id)), loose: d.loose.filter((x) => x !== id) } });
    }
    ws.data.remove("guard", id, "That guard");
    ws.record("guard.removed", g.name);
  })();
}


/** A guard says by link if they can come. */
export function answerFor(ws: Data, event: string, guard: string, ok: boolean): { key: string; ok: boolean; at: string; name: string } {
  const row = ws.data.find<EventRow>("event", event), a = row && lastApproval(ws, event, "roster"), f = a && JSON.parse(a.state) as Frozen;
  if (!f || !shiftsOf(f, guard).length) throw notFound("That shift");
  return { key: answerKey(f, guard), ok, at: new Date().toISOString(), name: f.doc.name };
}
