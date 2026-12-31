import type { Plan, Role } from "./types.ts";

/** Money in cents, so that sums are exact. `onTop`: taxes and insurance on pay, in percent. */
export type Rates = { pay: Record<Role, number>; bill: Record<Role, number>; onTop: number; extras: { name: string; cents: number }[] };
export type BidLine = { role: Role; people: number; hours: number; rate: number; cents: number };
export type Bid = { lines: BidLine[]; extras: { name: string; cents: number }[]; price: number; cost: number; margin: number | null };
/** Each shift is one call. Hours are paid hours: breaks are paid here, because the law on breaks differs by state. */
export function bid(p: Plan, r: Rates): Bid {
  const lines = (["guard", "lead"] as Role[]).map((role): BidLine => {
    const mine = p.shifts.filter((s) => s.role === role), slots = mine.reduce((n, s) => n + s.to - s.from, 0);
    return { role, people: mine.length, hours: slots / 4, rate: r.bill[role], cents: Math.round((slots * r.bill[role]) / 4) };
  }).filter((l) => l.people);
  const extras = r.extras.filter((x) => x.cents), price = [...lines, ...extras].reduce((n, x) => n + x.cents, 0);
  const cost = Math.round(lines.reduce((n, l) => n + l.hours * r.pay[l.role], 0) * (1 + r.onTop / 100)) + extras.reduce((n, x) => n + x.cents, 0);
  return { lines, extras, price, cost, margin: price ? (price - cost) / price : null };
}
/** What the client may see. Pay, cost and margin are not in it. */
export const forClient = (b: Bid) => ({ lines: b.lines, extras: b.extras, price: b.price });
