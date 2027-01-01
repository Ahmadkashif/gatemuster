import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { dayOf, setZone, zoneOf } from "../server/zone.ts";
import { type Event, FIGURES, type Rates, START, type Venue, VENUES } from "../engine/index.ts";
import { fill, warnings } from "./roster.ts";
import { absolute, addDays, answerKey, type Busy, clockAt, type Doc, findingsOf, type Frozen, type Guard, planOf, shiftsOf } from "./view.ts";

const MANAGER = "Renee Alcott";
const NAMES = "Adaeze Obi,Andre Fulton,Bianca Russo,Calvin Moss,Carmen Delgado,Curtis Hale,Dale Whitcomb,Deshawn Price,Elena Marsh,Farid Nasser,Gloria Tate,Hank Ostrowski,Imani Brooks,Jonah Pike,Kayla Benton,Lamar Quigley,Lucia Ferro,Marcus Vane,Mei Tanaka,Nate Colburn,Nora Whelan,Omar Siddiq,Paula Greer,Quentin Shaw,Rashad Moore,Rosa Trevino,Sam Lindqvist,Tasha Boyd,Theo Mercer,Tina Kowal,Umar Diallo,Vera Stokes,Walt Finney,Wendy Cho,Xavier Leon,Yolanda Pratt,Zeke Harmon,Aisha Grant,Boris Malik,Connie Webb,Dmitri Vale,Esther Lund".split(",");
export const RATES: Rates = { pay: { guard: 1950, lead: 2600 }, bill: { guard: 3450, lead: 4600 }, onTop: 14, extras: [] };
const ORDERS = {
  "walk:walk": "Walk in pairs. Keep the way between the food stands clear. Call the supervisor before you ask anyone to leave.",
  "parking:lot": "Keep the fire lane on the north side open. No drop-off at the bus stop.",
  "exit:x1": "Keep the exit clear for the whole event. Nobody comes in here.",
};

/** Fills a sample workspace: a company, its guards, and events in every state. Every name is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  db().prepare("update organization set name = ? where id = ?").run("Harbor & Elm Event Security", id);
  const TZ = zoneOf({ id }).zone; setZone({ id }, TZ);
  data.update("company", data.list<{ id: string }>("company")[0].id, { phone: "555-0142", rates: RATES, figures: FIGURES });
  const now = clockAt(TZ), today = now.date;
  const guards: Guard[] = NAMES.map((name, i) => {
    const g = { name, phone: `555-01${String(i + 10).padStart(2, "0")}`, email: i % 4 === 3 ? "" : `${name.split(" ")[0].toLowerCase()}@example.com`, lead: i % 7 === 0, trained: i % 5 < 3 };
    const ends = addDays(today, i === 11 ? 12 : 200 + i * 9);
    return { ...g, licenseEnds: ends, answers: {}, id: data.insert<{ id: string }>("guard", { ...g, license_ends: ends }).id };
  });
  const busy: Busy[] = [];
  const log = (at: string, action: string, subject: string, after: string | null = null) => db().prepare("insert into audit (workspace_id, user_id, user_name, action, subject, after, at) values (?, null, ?, ?, ?, ?, ?)").run(id, MANAGER, action, subject, after, at);
  const event = (days: number, e: Partial<Event>, venue: Venue, more: Partial<Doc> & { name: string }, upTo: "bid" | "plan" | "roster", made: number) => {
    const date = addDays(today, days), at = (k: number) => new Date(Date.parse(`${addDays(today, made)}T14:05:00Z`) + k * 60_000).toISOString();
    let doc: Doc = { date, client: "", site: "", status: "bid", venue, facts: { ...START, ...e }, figures: FIGURES, edits: [], rates: RATES, orders: {}, roster: {}, loose: [], ...more };
    const plan = planOf(doc), found = findingsOf(doc, plan);
    if (upTo === "roster") { doc = { ...doc, status: "won" }; doc.roster = fill(doc, plan, guards, busy); for (const s of plan.shifts) if (doc.roster[s.id]) busy.push({ guard: doc.roster[s.id], event: doc.name, from: absolute(date, s.from), to: absolute(date, s.to) }); }
    const row = data.insert<{ id: string }>("event", { name: doc.name, date, status: doc.status, doc, created_at: at(0) });
    log(at(0), "event.added", doc.name);
    const people = Object.fromEntries(Object.values(doc.roster).map((g) => [g, guards.find((x) => x.id === g)!.name])), state = { doc, plan, people } satisfies Frozen;
    if (upTo !== "bid") { const reason = found.length ? "Agreed with the client. They open the side gate early." : ""; data.insert("approval", { event_id: row.id, kind: "plan", number: 1, by_name: MANAGER, reason, findings: found, state, day: dayOf({ id }, at(40)), created_at: at(40) }); log(at(40), "plan.approved", `${doc.name}, plan 1`, reason || null); }
    if (upTo === "roster") {
      const w = warnings(doc, plan, guards, []).map((x) => ({ kind: "figure", text: x.text })), reason = w.length ? "Two more people come from our partner company." : "";
      data.insert("approval", { event_id: row.id, kind: "roster", number: 1, by_name: MANAGER, reason, findings: w, state, day: dayOf({ id }, at(90)), created_at: at(90) }); log(at(90), "roster.sent", `${doc.name}, roster 1`, reason || null);
      guards.forEach((g, i) => { if (shiftsOf(state, g.id).length && i % 6 !== 5) g.answers = { ...g.answers, [row.id]: { key: answerKey(state, g.id), ok: true, at: at(200 + i) } }; });
    }
    return { id: row.id, doc, plan };
  };
  const line = (e: ReturnType<typeof event>, slot: number, minutes: number, kind: string, text = "", shift: string | null = null, post: string | null = null) => {
    // Slots are in local time. The zone's offset on that day turns them into the time that is stored.
    const utc = Date.parse(`${e.doc.date}T00:00:00Z`), local = clockAt(TZ, new Date(utc + 12 * 3600_000)), off = absolute(e.doc.date, 48) - absolute(local.date, local.slot);
    data.insert("night", { event_id: e.id, kind, shift, post, text, by_name: MANAGER, created_at: new Date(utc + (slot + off) * 900_000 + minutes * 60_000).toISOString() });
  };
  const arrive = (e: ReturnType<typeof event>, until: number, absent = -1, out = false) => e.plan.shifts.forEach((s, i) => {
    if (s.from > until || !e.doc.roster[s.id]) return;
    if (i === absent) line(e, s.from, 9, "absent", "No answer on the phone", s.id); else line(e, s.from, (i * 7) % 11 - 9, "in", "", s.id);
    if (out && i !== absent && s.to <= until) line(e, s.to, (i * 5) % 8, "out", "", s.id);
  });

  const street = VENUES.street, field = VENUES.field, hall = VENUES.hall;
  const past = event(-9, { crowd: 1400, doors: 66, start: 72, end: 84, search: "look", place: "NY" }, field, { name: "Westfield High graduation", client: "Westfield High School", site: "Westfield High field, 40 Orchard Road", orders: ORDERS }, "roster", -30);
  arrive(past, 200, 4, true);
  line(past, 69, 4, "note", "North gate line reached the bus stop. Opened one more line, clear again after 10 minutes.");
  line(past, 77, 2, "note", "Guest felt faint in the home stands. First aid was there in 3 minutes.");
  line(past, 86, 11, "note", "Field clear, gates locked. Keys back to the school office.");
  // An event that is on right now, when it is daytime where the sample company is.
  const doors = now.slot >= 32 && now.slot <= 72 ? now.slot - 5 : 40;
  const live = event(0, { crowd: 1800, shape: "day", doors, start: doors, end: doors + 20, search: "ticket", place: "NY" }, street, { name: "Elm Street winter fair", client: "Elm Street Merchants", site: "Elm Street between 1st and 4th Avenue", orders: { "parking:lot": ORDERS["parking:lot"], "exit:x1": ORDERS["exit:x1"] } }, "roster", -21);
  if (now.slot >= doors - 2) { arrive(live, now.slot - 1, 2); line(live, doors - 1, 6, "note", "Briefing done. Everyone has a radio."); }
  event(11, { crowd: 3000, doors: 70, start: 76, end: 88, place: "GJ" }, field, { name: "County relay finals", client: "County Schools Athletics", site: "Riverside Stadium", orders: ORDERS }, "roster", -6);
  event(24, { crowd: 6000, shape: "day", doors: 40, start: 40, end: 76, alcohol: true, barEnd: 72, search: "ticket", place: "COS" }, street, { name: "Founders Day parade and street fair", client: "Downtown Association", site: "Main Street", rates: { ...RATES, extras: [{ name: "Radios, 12 sets", cents: 18000 }] } }, "plan", -3);
  event(38, { crowd: 700, alcohol: true, barEnd: 82, doors: 72, start: 76, end: 88, place: "LB" }, hall, { name: "Dockworkers' retirement dinner", client: "Local 88 social committee", site: "Pier Hall" }, "bid", -1);
  // More people than the gates can let in: the plan says so.
  event(52, { crowd: 5200, doors: 72, start: 76, end: 88, search: "wand", place: null }, field, { name: "State cross-country meet", client: "", site: "Fairground field" }, "bid", 0);
  for (const g of guards) if (Object.keys(g.answers).length) data.update("guard", g.id, { answers: g.answers });
  data.insert("venue", { name: "Riverside Stadium", venue: { ...field, name: "Riverside Stadium" } });
  data.insert("venue", { name: "Pier Hall", venue: { ...hall, name: "Pier Hall" } });
}
