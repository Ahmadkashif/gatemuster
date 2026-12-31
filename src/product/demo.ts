// The event on the home page, planned on the server by the same code as the product.
import { bid, FIGURES, plan, START, type Venue, VENUES } from "../engine/index.ts";
import { type Scene, sceneOf } from "./view.ts";

export type Frame = { scene: Scene; on: number; wait: number; lines: number };
export type Demo = { venue: Venue; from: number; crowds: number[]; plans: { frames: Frame[]; present: number[]; shifts: number; hours: number; peak: number; trained: number; price: number }[] };
const CROWDS = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500], RATES = { pay: { guard: 1950, lead: 2600 }, bill: { guard: 3450, lead: 4600 }, onTop: 14, extras: [] };
let kept: Demo | null = null;
export function demo(): Demo {
  if (kept) return kept;
  const venue = VENUES.field; let from = 0;
  const plans = CROWDS.map((crowd) => {
    const e = { ...START, crowd, place: "NY" as const }, p = plan(venue, e, FIGURES); from = p.from;
    const frames = Array.from({ length: p.to - p.from }, (_, k): Frame => { const g = k - (e.doors - p.from), m = g * 15 + 7; return { scene: sceneOf(p, p.from + k, e), on: p.onDuty[k], lines: p.gates.reduce((n, x) => n + (x.lanes[g] ?? 0), 0), wait: Math.ceil(Math.max(0, ...p.gates.map((x) => (m >= 0 ? x.wait[m] ?? 0 : 0)))) }; });
    return { frames, present: p.present, shifts: p.shifts.length, hours: p.paid / 4, peak: p.peak, trained: p.trained, price: bid(p, RATES).price };
  });
  return (kept = { venue, from, crowds: CROWDS, plans });
}
