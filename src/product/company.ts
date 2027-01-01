import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import type { Workspace } from "../server/workspace.ts";
import { keepDays } from "../server/zone.ts";
import { type Figures, FIGURES, type Rates } from "../engine/index.ts";
import type { Guard } from "./view.ts";

type Ws = Pick<Workspace, "id" | "data" | "record">;
type Row = Record<string, string | number | null>;
export type Company = { tz: string; phone: string; rates: Rates | null; figures: Figures };

export function readCompany(ws: Pick<Ws, "data">): Company & { made: boolean } {
  const [r] = ws.data.list<Row>("company");
  return r ? { tz: String(r.tz), phone: String(r.phone), rates: r.rates ? JSON.parse(String(r.rates)) : null, figures: JSON.parse(String(r.figures)), made: true } : { tz: "America/New_York", phone: "", rates: null, figures: FIGURES, made: false };
}
export function saveCompany(ws: Ws, c: Company, quiet = false) {
  const [r] = ws.data.list<Row>("company"), old = readCompany(ws), row = { tz: c.tz, phone: c.phone, rates: c.rates && JSON.stringify(c.rates), figures: JSON.stringify(c.figures) };
  db().transaction(() => {
    keepDays(ws, c.tz);
    if (r) ws.data.update("company", String(r.id), row); else ws.data.insert("company", row);
    if (!quiet) ws.record("company.changed", null, old, c);
  })();
}

export const toGuard = (r: Row): Guard => ({ id: String(r.id), name: String(r.name), phone: String(r.phone), email: String(r.email), lead: !!r.lead, trained: !!r.trained, licenseEnds: r.license_ends as string | null, answers: JSON.parse(String(r.answers)) });
export const readGuards = (ws: Pick<Ws, "data">) => ws.data.list<Row>("guard", { order: "name" }).map(toGuard);
export type GuardFacts = Omit<Guard, "id" | "answers">;
const row = ({ licenseEnds, ...g }: GuardFacts) => ({ ...g, license_ends: licenseEnds });
const same = (ws: Ws, name: string, id?: string) => readGuards(ws).some((g) => g.id !== id && g.name.toLowerCase() === name.toLowerCase());
export function addGuards(ws: Ws, given: GuardFacts[]): Guard[] {
  assertRoom(ws.id, "guards", { adding: given.length });
  return db().transaction(() => given.map((g) => {
    if (same(ws, g.name)) throw new Oops(409, `${g.name} is already on the list. Add a letter to tell them apart.`);
    ws.record("guard.added", g.name);
    return toGuard(ws.data.insert<Row>("guard", row(g)));
  }))();
}
export function changeGuard(ws: Ws, id: string, given: GuardFacts): Guard {
  const old = toGuard(ws.data.get<Row>("guard", id, "That guard"));
  if (same(ws, given.name, id)) throw new Oops(409, `${given.name} is already on the list.`);
  const g = toGuard(ws.data.update<Row>("guard", id, row(given)));
  ws.record("guard.changed", g.name, old, g);
  return g;
}
