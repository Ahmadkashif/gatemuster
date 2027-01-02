import type { Door, Venue } from "@/engine/types";
import { halves, LINE, type Name, placeNames } from "@/product/labels";
import type { Scene } from "@/product/view";

const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Which way is out at a gate: across the edge of the area it stands on, else away from the middle of the site. */
function outward(v: Venue, d: Door): [number, number] {
  let best = Math.max(v.w, v.h) * 0.05, way: [number, number] | null = null;
  for (const a of [...v.areas.filter((a) => a.kind === "floor" || a.kind === "seats"), { x: 0, y: 0, w: v.w, h: v.h }]) {
    const dx = Math.max(a.x - d.x, 0, d.x - a.x - a.w), dy = Math.max(a.y - d.y, 0, d.y - a.y - a.h);
    for (const [far, ox, oy] of [[Math.hypot(d.x - a.x, dy), -1, 0], [Math.hypot(d.x - a.x - a.w, dy), 1, 0], [Math.hypot(d.y - a.y, dx), 0, -1], [Math.hypot(d.y - a.y - a.h, dx), 0, 1]]) if (far < best) { best = far; way = [ox, oy]; }
  }
  if (way) return way;
  const x = (d.x - v.w / 2) / v.w, y = (d.y - v.h / 2) / v.h;
  return Math.abs(x) >= Math.abs(y) ? [Math.sign(x) || 1, 0] : [0, Math.sign(y) || 1];
}
function grid(n: number, x: number, y: number, w: number, h: number): [number, number][] {
  if (!n) return [];
  const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w) / h)))), rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols, here = Math.min(cols, n - r * cols); return [x + (w * (c + 0.5)) / here, y + (h * (r + 0.5)) / rows]; });
}
export const Vest = ({ x, y, s, on }: { x: number; y: number; s: number; on?: boolean }) => (
  <g transform={`translate(${r1(x)} ${r1(y)}) scale(${r1(s)})`} className={on ? "vest vest-on" : "vest"}><circle cy="-.62" r=".25" /><path d="M-.56-.26-.2-.4 0-.12.2-.4.56-.26.48.62H-.48Z" /><path d="M-.5.2H.5" className="vest-band" /></g>
);

/** The site seen from above: areas, gates, the crowd, the lines outside and a guard at each post. */
export function Ground({ venue: v, scene, label, pick, chosen, mine, names = true, picture }: {
  venue: Venue; scene?: Scene; label: string; pick?: (place: string) => void; chosen?: string | null;
  /** Shows one person's own post in place of everybody's. */ mine?: string | null; names?: boolean; picture?: string | null;
}) {
  const u = Math.max(v.w, v.h * 1.3) / 100, pad = 9 * u, s = 3.1 * u;
  const floors = v.areas.filter((a) => a.kind === "floor" || a.kind === "seats"), ground = floors.reduce((n, a) => n + a.w * a.h, 0) || 1;
  const dots: string[] = [];
  if (scene) for (const [j, a] of floors.entries()) { const n = Math.round((scene.inside / scene.dot) * ((a.w * a.h) / ground)); for (let i = 1; i <= n; i++) dots.push(`M${r1(a.x + u + halton(i + j * 7, 2) * (a.w - 2 * u))} ${r1(a.y + u + halton(i + j * 7, 3) * (a.h - 2 * u))}h0`); }
  const two = (a: { name: string; w: number }) => a.name.includes(" ") && a.name.length * 1.32 * u > a.w;
  const vests: { x: number; y: number; at: string }[] = [], more: { x: number; y: number; n: number }[] = [];
  const lines: string[] = [];
  for (const d of v.doors) {
    const [ox, oy] = outward(v, d), n = scene?.at[d.id] ?? 0, across = Math.min(n, 8);
    for (let i = 0; i < Math.min(n, 24); i++) { const c = (i % 8) - (Math.min(across, n - Math.floor(i / 8) * 8) - 1) / 2, r = Math.floor(i / 8); vests.push({ x: d.x - ox * (2.6 + r * 3) * u + oy * c * 2.7 * u, y: d.y - oy * (2.6 + r * 3) * u + ox * c * 2.7 * u, at: d.id }); }
    const q = Math.min(90, Math.round((scene?.lines[d.id] ?? 0) / (scene?.dot ?? 1) + 0.49)), wide = Math.max(3, Math.ceil(q / 6));
    for (let i = 0; i < q; i++) { const c = (i % wide) - (wide - 1) / 2, r = Math.floor(i / wide); lines.push(`M${r1(d.x + ox * (2.6 + r * 1.25) * u + oy * c * 1.3 * u)} ${r1(d.y + oy * (2.6 + r * 1.25) * u + ox * c * 1.3 * u)}h0`); }
  }
  for (const a of v.areas) { const n = scene?.at[a.id] ?? 0, most = Math.max(1, Math.floor((a.w * a.h) / (s * s * 1.7))), show = Math.min(n, most); const top = names && a.h > 9 * u ? (two(a) ? 6.5 : 4) * u : 0; for (const [x, y] of grid(show, a.x + u, a.y + top, a.w - 2 * u, a.h - top)) vests.push({ x, y, at: a.id }); if (n > show) more.push({ x: a.x + a.w, y: a.y + a.h, n }); }
  const me = mine ? [...v.areas.map((a) => ({ id: a.id, x: a.x + a.w / 2, y: a.y + a.h / 2 })), ...v.doors].find((p) => p.id === mine) : null;
  // A narrow drawing has larger letters (style.css), so a name can need another place there. Then it is drawn twice and the style shows one.
  const size = { wide: 2.35 * u, slim: 3.7 * u }, way = (d: Door) => outward(v, d);
  const wide = names ? placeNames(v, way, u, pad, size.wide, v.areas.filter((a) => a.w > 9 * u)) : [], slim = names ? placeNames(v, way, u, pad, size.slim) : [];
  const same = (a: Name, b: Name) => a.x === b.x && a.y === b.y && a.anchor === b.anchor && a.lines.length === b.lines.length;
  const titles = wide.flatMap((n, i) => (same(n, slim[i]) ? [{ n, at: "" }] : [{ n, at: " g-wide" }, { n: slim[i], at: " g-slim" }]));
  const press = (id: string) => (pick ? { onClick: () => pick(id), style: { cursor: "pointer" } } : {});
  return (
    <svg viewBox={`${-pad} ${-pad} ${v.w + 2 * pad} ${v.h + 2 * pad}`} className="ground" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} style={{ ["--u" as string]: `${r1(u)}px` }}>
      <rect x={-pad} y={-pad} width={v.w + 2 * pad} height={v.h + 2 * pad} className="g-street" />
      <rect width={v.w} height={v.h} className="g-site" rx={u} />
      {picture && <image href={picture} width={v.w} height={v.h} preserveAspectRatio="none" opacity=".75" />}
      {v.areas.map((a) => (
        <g key={a.id} {...press(a.id)} className={`g-area g-${a.kind}${chosen === a.id ? " g-chosen" : ""}`}>
          <rect x={a.x} y={a.y} width={a.w} height={a.h} rx={u * 0.8} />
          {a.kind === "seats" && Array.from({ length: Math.min(12, Math.floor(a.h / (2 * u))) }, (_, i) => <path key={i} d={`M${a.x + u} ${a.y + (i + 1) * 2 * u}h${a.w - 2 * u}`} className="g-row" />)}
          {a.kind === "parking" && Array.from({ length: Math.min(40, Math.floor(a.w / (3 * u))) }, (_, i) => <path key={i} d={`M${a.x + (i + 0.5) * 3 * u} ${a.y + a.h}v${-Math.min(5 * u, a.h * 0.4)}`} className="g-row" />)}
        </g>
      ))}
      {dots.length > 0 && <path d={dots.join("")} className="g-crowd" />}
      {lines.length > 0 && <path d={lines.join("")} className="g-line" />}
      {v.doors.map((d) => { const [ox, oy] = outward(v, d), w = d.kind === "gate" ? 7 : 4; return <path key={d.id} {...press(d.id)} d={`M${d.x - oy * w * u} ${d.y - ox * w * u}L${d.x + oy * w * u} ${d.y + ox * w * u}`} className={`g-door g-${d.kind}${chosen === d.id ? " g-chosen" : ""}`} />; })}
      {!mine && vests.map((x, i) => <Vest key={i} x={x.x} y={x.y} s={s} on={chosen === x.at} />)}
      {more.map((m) => <text key={m.x} x={m.x - u} y={m.y - u} textAnchor="end" className="g-count">{m.n}</text>)}
      {me && <g><circle cx={me.x} cy={me.y} r={5 * u} className="g-me" /><Vest x={me.x} y={me.y} s={5 * u} on /></g>}
      {names && v.areas.filter((a) => a.w > 9 * u).map((a) => <text key={a.id} x={a.x + u} y={a.y + (a.h > 9 * u ? 3 * u : -1.7 * u)} className="g-name">{two(a) && a.h > 9 * u ? halves(a.name).map((t, i) => <tspan key={i} x={a.x + u} dy={i * 2.6 * u}>{t}</tspan>) : a.name}</text>)}
      {titles.map(({ n, at }) => <text key={at + n.id} x={r1(n.x)} y={r1(n.y)} textAnchor={n.anchor} className={`g-name g-door-name${at}`}>{n.lines.length > 1 ? n.lines.map((t, i) => <tspan key={i} x={r1(n.x)} dy={i ? `${LINE}em` : 0}>{t}</tspan>) : n.lines[0]}</text>)}
    </svg>
  );
}
