import { expect, test } from "vitest";
import { type Venue, VENUES } from "@/engine";
import { boxOf, halves, type Name, placeNames } from "@/product/labels";

const way = (v: Venue) => (d: { x: number; y: number }): [number, number] => { const x = (d.x - v.w / 2) / v.w, y = (d.y - v.h / 2) / v.h; return Math.abs(x) >= Math.abs(y) ? [Math.sign(x) || 1, 0] : [0, Math.sign(y) || 1]; };
function faults(v: Venue, size: number): string[] {
  const u = Math.max(v.w, v.h * 1.3) / 100, pad = 9 * u, names: Name[] = placeNames(v, way(v), u, pad, size * u), b = names.map((n) => boxOf(n, size * u)), out: string[] = [];
  expect(names.map((n) => n.id)).toEqual(v.doors.map((d) => d.id));
  b.forEach((a, i) => { if (a.x0 < -pad || a.y0 < -pad || a.x1 > v.w + pad || a.y1 > v.h + pad) out.push(`${v.doors[i].name} is cut off`); b.slice(0, i).forEach((c, j) => { if (a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1) out.push(`${v.doors[i].name} lies on ${v.doors[j].name}`); }); });
  return out;
}
test.each(Object.values(VENUES).flatMap((v) => [[v.name, v, 2.35], [v.name, v, 3.7]] as const))("every gate name in %s can be read, also in large letters", (_, v, size) => expect(faults(v, size)).toEqual([]));
test("long names of gates close together are kept apart", () => {
  const gate = (id: string, name: string, x: number) => ({ id, name, kind: "gate" as const, x, y: 0, lanes: 4, share: 50 });
  expect(faults({ ...VENUES.field, doors: [gate("a", "North entrance for families with small children", 300), gate("b", "North entrance for season ticket holders", 380), gate("c", "Accessible entrance", 460)] }, 3.7)).toEqual([]);
});
test("a name with one word is not cut in two", () => expect([halves("Haupteingang"), halves("Second Street exit")]).toEqual([["Haupteingang"], ["Second ", "Street exit"]]));
