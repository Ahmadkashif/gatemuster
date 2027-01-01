import { FIGURES } from "../engine/index.ts";
import { clockAt } from "../product/view.ts";
import { db } from "./db.ts";
import { scoped } from "./scoped.ts";

/** Used while nobody has told us the zone. */
export const DEFAULT_ZONE = "America/New_York";
type In = { id: string };

/** The zone's proper name, or null when there is no such zone. */
export function zoneName(given: unknown): string | null {
  if (typeof given !== "string" || !/^[A-Za-z][\w+/-]{1,63}$/.test(given)) return null;
  try { return new Intl.DateTimeFormat("en-US", { timeZone: given }).resolvedOptions().timeZone; } catch { return null; }
}

/** The zone on the "Rates and figures" page. `known` is false when the default is used. */
export function zoneOf(ws: In): { zone: string; known: boolean } {
  const r = db().prepare("select tz from company where workspace_id = ?").get(ws.id) as { tz: string } | undefined;
  return { zone: r?.tz ?? DEFAULT_ZONE, known: !!r };
}
/** Call this before the zone changes: approvals from before we saved the day keep the one they show now. */
export function keepDays(ws: In, next: string) {
  if (next === zoneOf(ws).zone) return;
  const save = db().prepare("update approval set day = ? where id = ?");
  for (const a of db().prepare("select id, created_at from approval where workspace_id = ? and day is null").all(ws.id) as { id: string; created_at: string }[]) save.run(dayOf(ws, a.created_at), a.id);
}
export function setZone(ws: In, tz: string) {
  keepDays(ws, tz);
  const data = scoped(ws.id), [r] = data.list<{ id: string }>("company");
  if (r) data.update("company", r.id, { tz }); else data.insert("company", { tz, figures: JSON.stringify(FIGURES) });
}

/** For a new workspace: the zone that the browser sent, if it is a real one. */
export function firstZone(ws: In, headers: Headers) {
  const zone = zoneName(headers.get("x-time-zone"));
  if (zone) setZone(ws, zone);
}

/** The day of a moment in this workspace, such as "2027-01-04". */
export const dayOf = (ws: In, moment: string | number | Date): string => clockAt(zoneOf(ws).zone, new Date(moment)).date;
/** Today in this workspace. */
export const today = (ws: In) => dayOf(ws, Date.now());
