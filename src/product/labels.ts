// Where the names of gates and exits stand in a drawing, so that each one can be read.
import type { Area, Door, Venue } from "../engine/index.ts";

export type Name = { id: string; lines: string[]; x: number; y: number; anchor: "start" | "middle" | "end" };
type Box = { x0: number; y0: number; x1: number; y1: number };
/** About how wide a line of bold Overpass is, in letter heights, from the measured widths of its letters. */
export const widthOf = (t: string) => [...t].reduce((n, c) => n + (/[ijlI .,:;'|]/.test(c) ? 0.3 : /[frt1()\-]/.test(c) ? 0.42 : /[mwMW@%]/.test(c) ? 0.88 : c > "\u2e80" ? 1 : /[A-Z&0]/.test(c) ? 0.7 : 0.6), 0);
/** A long name on two lines, cut at the space nearest to the middle. */
export function halves(t: string): string[] {
  const at = [...t.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
  return at === undefined ? [t] : [`${t.slice(0, at)} `, t.slice(at + 1)];
}
/** From one line of a name to the next, in letter heights. */
export const LINE = 1.1;
/** The space a name takes. Overpass reaches 0.88 of its size above the line and 0.38 below. */
export function boxOf(n: Name, size: number): Box {
  const w = Math.max(...n.lines.map((t) => widthOf(t.trim()))) * size, x0 = n.anchor === "start" ? n.x : n.anchor === "end" ? n.x - w : n.x - w / 2;
  return { x0, x1: x0 + w, y0: n.y - 0.88 * size, y1: n.y + ((n.lines.length - 1) * LINE + 0.38) * size };
}
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** A name keeps its usual place beside its gate. Only when it would be cut off, or lie on another name, does it move to the nearest free place. */
export function placeNames(v: Venue, way: (d: Door) => [number, number], u: number, pad: number, size: number, areas: Area[] = []): Name[] {
  const edge = { x0: -pad, y0: -pad, x1: v.w + pad, y1: v.h + pad }, done: Box[] = [], out: Name[] = [];
  const marks = v.doors.map((d) => { const [ox, oy] = way(d), w = (d.kind === "gate" ? 7.6 : 4.6) * u; return { id: d.id, x0: d.x - Math.abs(oy) * w - u * Math.abs(ox), x1: d.x + Math.abs(oy) * w + u * Math.abs(ox), y0: d.y - Math.abs(ox) * w - u * Math.abs(oy), y1: d.y + Math.abs(ox) * w + u * Math.abs(oy) }; });
  const titles = areas.map((a) => boxOf({ id: a.id, lines: [a.name], x: a.x + u, y: a.y + (a.h > 9 * u ? 3 * u : -1.7 * u), anchor: "start" }, size));
  const cut = (b: Box) => { const all = (b.x1 - b.x0) * (b.y1 - b.y0); return all - shared(b, edge); };
  const hidden = (b: Box) => cut(b) + done.reduce((n, x) => n + shared(b, x), 0);
  const usual = (d: Door): Name => {
    const [ox, oy] = way(d), far = (d.kind === "gate" ? 8.5 : 5.5) * u;
    return ox ? { id: d.id, lines: [d.name], x: d.x + (ox > 0 ? pad - u : u - pad), y: d.y - 8.5 * u, anchor: ox > 0 ? "end" : "start" } : { id: d.id, lines: [d.name], x: d.x - far, y: d.y + (oy > 0 ? 3.6 : -1.8) * u, anchor: "end" };
  };
  const others = (d: Door): Name[] => {
    const [ox, oy] = way(d), far = (d.kind === "gate" ? 8.5 : 5.5) * u, all: Name[] = [], a = usual(d);
    for (const lines of [[d.name], halves(d.name)]) {
      const more = (lines.length - 1) * LINE * size;
      for (let step = 0; step < 5; step++) {
        const off = step * 1.3 * size;
        if (ox) for (const y of [a.y - more - off, d.y + 8.5 * u + 0.88 * size + off]) all.push({ ...a, lines, y });
        // Beside the gate, first outside and then inside the site.
        else for (const y of oy > 0 ? [a.y + off, d.y - 1.8 * u - more - off] : [a.y - more - off, d.y + 3.6 * u + off]) for (const [x, anchor] of [[d.x - far, "end"], [d.x + far, "start"]] as const) all.push({ id: d.id, lines, x, y, anchor });
      }
      // Pushed in from the edge, for a name that is wide beside a small drawing.
      for (const n of [...all]) if (n.lines === lines) { const b = boxOf(n, size), dx = Math.max(0, edge.x0 + u - b.x0) - Math.max(0, b.x1 - edge.x1 + u), dy = Math.max(0, edge.y0 - b.y0) - Math.max(0, b.y1 - edge.y1); if (dx || dy) all.push({ ...n, x: n.x + dx, y: n.y + dy }); }
    }
    return all;
  };
  // Names that fit where they usually stand come first, so that one that has to move goes around them.
  const order = [...v.doors].sort((a, b) => Number(cut(boxOf(usual(a), size)) > 0) - Number(cut(boxOf(usual(b), size)) > 0));
  for (const d of order) {
    let best = usual(d);
    if (hidden(boxOf(best, size)) > 0) {
      let least = Infinity;
      others(d).forEach((n) => {
        const b = boxOf(n, size), covers = marks.reduce((s, m) => s + (m.id === d.id ? 0 : shared(b, m)), 0) + titles.reduce((s, t) => s + shared(b, t), 0);
        const far = Math.hypot(Math.max(b.x0 - d.x, 0, d.x - b.x1), Math.max(b.y0 - d.y, 0, d.y - b.y1)), [ox, oy] = way(d), inside = oy && (b.y0 + b.y1 - 2 * d.y) * oy < 0;
        // Readable first, then clear of other gates and titles, then close to its own gate, outside the site and on one line.
        const cost = (hidden(b) * 1000 + covers * 10) / size + far + (inside ? 8 * u : 0) + (n.lines.length - 1) * 4 * u + (ox && n.x !== usual(d).x ? u : 0);
        if (cost < least) { least = cost; best = n; }
      });
    }
    done.push(boxOf(best, size)); out.push(best);
  }
  return v.doors.map((d) => out.find((n) => n.id === d.id)!);
}
