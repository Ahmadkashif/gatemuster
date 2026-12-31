import { FROM, MATCHES } from "./measured.ts";
import { type Event, type Shape, SLOT } from "./types.ts";

export const SHAPES: Record<Shape, { name: string; note: string }> = {
  start: { name: "Most come just before the start", note: "Measured at the turnstiles of four soccer matches in Bilbao in 2025." },
  early: { name: "Most come well before the start", note: "Our planning figure: the measured shape, twice as wide." },
  waiting: { name: "A line is waiting when the doors open", note: "Our planning figure: a third are there at the doors, the rest as measured." },
  day: { name: "They come and go all day", note: "Our planning figure: arrivals rise to the middle of the day and fall, and people stay 3 hours." },
};
const mean = (days: number[][]) => days[0].map((_, i) => days.reduce((n, d) => n + d[i], 0) / days.length);
export const measured = mean(Object.values(MATCHES));

/** People who come to the gates in each minute from the opening of the doors to the end. Those who came earlier stand in line at the first minute. */
export function arrivals(e: Event, shape: number[] = measured): number[] {
  const open = e.doors * SLOT, start = e.start * SLOT, minutes = (e.end - e.doors) * SLOT;
  const out = new Array<number>(minutes).fill(0);
  const put = (minute: number, share: number) => { out[Math.max(0, Math.min(minutes - 1, minute - open))] += share; };
  if (e.shape === "day") for (let m = 0; m < minutes; m++) out[m] = Math.min(m + 1, minutes - m) ** 1.5;
  else {
    const wide = e.shape === "early" ? 2 : 1;
    shape.forEach((share, i) => { const t = FROM + i; for (let k = 0; k < wide; k++) put(start + (t < 0 ? t * wide + k : t), share / wide); });
    if (e.shape === "waiting") { const all = out.reduce((a, b) => a + b); out[0] += all / 2; }
  }
  const all = out.reduce((a, b) => a + b);
  return out.map((x) => (x / all) * e.crowd);
}
/** The days a gate plan must hold for: each measured match as it was, and 5 minutes earlier and later. */
export function busyDays(e: Event): number[][] {
  if (e.shape === "day") return [arrivals(e)];
  return Object.values(MATCHES).flatMap((m) => [-5, 0, 5].map((by) => arrivals(e, m.map((_, i) => m[i - by] ?? 0))));
}
/** How many are inside at the start of each slot from `from` to `to`. */
export function presence(e: Event, came: number[], from: number, to: number): number[] {
  const STAY = 180, CLEAR = 30, end = (e.end - e.doors) * SLOT, sum = [0];
  for (const n of came) sum.push(sum.at(-1)! + n);
  const by = (m: number) => sum[Math.max(0, Math.min(came.length, m))];
  return Array.from({ length: to - from }, (_, k) => {
    const m = (from + k - e.doors) * SLOT;
    const inside = (x: number) => by(x) - (e.shape === "day" ? by(x - STAY) : 0);
    // The busiest moment of the slot, so that a plan is not made for its quiet edge.
    const n = Math.max(inside(Math.min(m, end)), inside(Math.min(m + SLOT, end)));
    return Math.round(m >= end ? n * Math.max(0, 1 - (m - end) / CLEAR) : n);
  });
}
