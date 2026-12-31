"use client";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import type { Area, AreaKind, Door, Venue } from "@/engine/types";
import type { EventView } from "@/product/view";
import { Num, pictureOf, Text, Tick, useEvent } from "./bits";
import { EventHead } from "./event-head";
import { Ground } from "./ground";
import { send } from "./send";

export const KINDS: Record<AreaKind, string> = { floor: "Standing or walking area", seats: "Seats or stands", stage: "Platform or stage", bar: "Bar", backstage: "Staff door", parking: "Parking", command: "Command post" };
const GRID = 5, snap = (n: number) => Math.round(n / GRID) * GRID, clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Draw the site: put areas, gates and exits where they are. Everything also works with the number fields. */
export function VenueDesk({ first }: { first: EventView }) {
  const desk = useEvent(first), saved = desk.view.doc.venue, [v, setV] = useState<Venue>(saved), [id, setId] = useState<string | null>(null), [say, setSay] = useState(""), [error, setError] = useState(""), [keep, setKeep] = useState("");
  const drag = useRef<{ id: string; dx: number; dy: number; size: boolean } | null>(null), box = useRef<HTMLDivElement>(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved), area = v.areas.find((a) => a.id === id), door = v.doors.find((x) => x.id === id), u = Math.max(v.w, v.h * 1.3) / 100, pad = 9 * u;
  // Undo and other people's changes come from the server. They replace the drawing here when it had no changes of its own.
  const [base, setBase] = useState(saved); if (saved !== base) { setBase(saved); if (JSON.stringify(v) === JSON.stringify(base) || JSON.stringify(v) === JSON.stringify(saved)) setV(saved); }
  const put = (x: Partial<Venue>) => { setV({ ...v, ...x }); setSay(""); };
  const setArea = (to: string, x: Partial<Area>) => put({ areas: v.areas.map((a) => (a.id === to ? { ...a, ...x } : a)) }), setDoor = (to: string, x: Partial<Door>) => put({ doors: v.doors.map((a) => (a.id === to ? { ...a, ...x } : a)) });
  const point = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * (v.w + 2 * pad) - pad, ((e.clientY - r.top) / r.height) * (v.h + 2 * pad) - pad]; };
  const down = (e: PointerEvent) => {
    const [x, y] = point(e), d = v.doors.find((q) => Math.hypot(q.x - x, q.y - y) < 5 * u), a = d ? null : [...v.areas].reverse().find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h), hit = d ?? a;
    setId(hit?.id ?? null); if (!hit) return;
    drag.current = { id: hit.id, dx: x - hit.x, dy: y - hit.y, size: !!a && a.id === id && x > a.x + a.w - 3.5 * u && y > a.y + a.h - 3.5 * u };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveTo = (g: string, x: number, y: number) => { const a = v.areas.find((q) => q.id === g); if (a) setArea(g, { x: clamp(snap(x), 0, v.w - a.w), y: clamp(snap(y), 0, v.h - a.h) }); else setDoor(g, { x: clamp(snap(x), 0, v.w), y: clamp(snap(y), 0, v.h) }); };
  const drags = (e: PointerEvent) => { const g = drag.current; if (!g) return; const [x, y] = point(e), a = v.areas.find((q) => q.id === g.id); if (g.size && a) setArea(g.id, { w: clamp(snap(x - a.x), 10, v.w - a.x), h: clamp(snap(y - a.y), 10, v.h - a.y) }); else moveTo(g.id, x - g.dx, y - g.dy); };
  const keys = (e: KeyboardEvent) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = area ?? door; if (!by || !s) return; e.preventDefault(); moveTo(s.id, s.x + by[0] * GRID, s.y + by[1] * GRID); };
  const fresh = () => crypto.randomUUID().slice(0, 8);
  const addArea = (kind: AreaKind) => { const n = fresh(), w = clamp(snap(v.w / 5), 10, v.w), h = clamp(snap(v.h / 5), 10, v.h); put({ areas: [...v.areas, { id: n, name: KINDS[kind], kind, x: snap((v.w - w) / 2), y: snap((v.h - h) / 2), w, h }] }); setId(n); };
  const addDoor = (kind: "gate" | "exit") => { const n = fresh(); put({ doors: [...v.doors, { id: n, name: kind === "gate" ? "New gate" : "New exit", kind, x: snap(v.w / 2), y: v.h, lanes: kind === "gate" ? 4 : 0, share: kind === "gate" ? 20 : 0 }] }); setId(n); };
  const shares = v.doors.reduce((n, x) => n + (x.kind === "gate" && x.lanes ? x.share : 0), 0) || 1;
  const save = async () => { setError(""); if (!(await desk.change({ do: "venue", venue: v }))) setSay("Saved. The plan is counted again."); };
  return (
    <>
      <EventHead desk={desk} />
      <div className="drawing">
        <section aria-label="Drawing">
          <div className="buttons add"><span>Add</span>{(["floor", "seats", "stage", "bar", "backstage", "parking", "command"] as AreaKind[]).map((k) => <button key={k} type="button" className="secondary small" onClick={() => addArea(k)}>{KINDS[k]}</button>)}<button type="button" className="secondary small" onClick={() => addDoor("gate")}>Gate</button><button type="button" className="secondary small" onClick={() => addDoor("exit")}>Exit</button></div>
          <div ref={box} className="canvas" tabIndex={0} role="application" aria-label="Drawing of the site. Choose a thing in the list below, then move it with the arrow keys." onPointerDown={down} onPointerMove={drags} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={keys}>
            <Ground venue={v} label={`${v.name}, ${v.w} by ${v.h} feet`} chosen={id} picture={pictureOf(v)} />
            {area && <svg className="handle" viewBox={`${-pad} ${-pad} ${v.w + 2 * pad} ${v.h + 2 * pad}`} aria-hidden="true"><rect x={area.x + area.w - 3 * u} y={area.y + area.h - 3 * u} width={3 * u} height={3 * u} /></svg>}
          </div>
          <p><small>Drag a thing to move it. Drag the yellow corner to make an area larger. One step is {GRID} feet. {v.w} by {v.h} feet in all.</small></p>
          <ul className="things">{[...v.areas, ...v.doors].map((x) => <li key={x.id}><button type="button" className={id === x.id ? "small" : "secondary small"} aria-pressed={id === x.id} onClick={() => setId(id === x.id ? null : x.id)}>{x.name || "No name"}</button></li>)}</ul>
        </section>
        <aside className="stack">
          <div className="save"><button type="button" disabled={!dirty || desk.busy} onClick={save}>{dirty ? "Save the drawing" : "Drawing is saved"}</button>{dirty && <button type="button" className="quiet" onClick={() => { setV(saved); setId(null); }}>Drop my changes</button>}<p role="status" className="good">{say}</p><p role="alert" className="error">{desk.error || error}</p></div>
          {area && <fieldset><legend>{area.name || "Area"}</legend>
            <Text label="Name" value={area.name} max={40} set={(name) => setArea(area.id, { name })} />
            <label className="field"><span>What it is</span><select value={area.kind} onChange={(e) => setArea(area.id, { kind: e.target.value as AreaKind })}>{Object.entries(KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
            <div className="grid"><Num label="Wide" unit="feet" value={area.w} set={(w) => setArea(area.id, { w })} min={4} max={Math.max(4, v.w - area.x)} /><Num label="Deep" unit="feet" value={area.h} set={(h) => setArea(area.id, { h })} min={4} max={Math.max(4, v.h - area.y)} /><Num label="From the left" unit="feet" value={area.x} set={(x) => setArea(area.id, { x })} max={Math.max(0, v.w - area.w)} /><Num label="From the top" unit="feet" value={area.y} set={(y) => setArea(area.id, { y })} max={Math.max(0, v.h - area.h)} /></div>
            <button type="button" className="quiet" onClick={() => { put({ areas: v.areas.filter((a) => a.id !== id) }); setId(null); }}>Remove {area.name}</button></fieldset>}
          {door && <fieldset><legend>{door.name || "Gate"}</legend>
            <Text label="Name" value={door.name} max={40} set={(name) => setDoor(door.id, { name })} />
            <label className="field"><span>What it is</span><select value={door.kind} onChange={(e) => { const kind = e.target.value as Door["kind"]; setDoor(door.id, kind === "gate" ? { kind, lanes: Math.max(1, door.lanes), share: door.share || 20 } : { kind }); }}><option value="gate">Gate: people come in here</option><option value="exit">Exit only</option></select></label>
            {door.kind === "gate" && <div className="grid"><Num label="Lines that fit side by side" value={door.lanes} set={(lanes) => setDoor(door.id, { lanes })} min={1} max={40} /><Num label="Share of the crowd" value={door.share} set={(share) => setDoor(door.id, { share })} min={0} max={1000} hint={`Now ${Math.round((door.share / shares) * 100)}% of everybody`} /></div>}
            <div className="grid"><Num label="From the left" unit="feet" value={door.x} set={(x) => setDoor(door.id, { x })} max={v.w} /><Num label="From the top" unit="feet" value={door.y} set={(y) => setDoor(door.id, { y })} max={v.h} /></div>
            <button type="button" className="quiet" onClick={() => { put({ doors: v.doors.filter((a) => a.id !== id) }); setId(null); }}>Remove {door.name}</button></fieldset>}
          {!area && !door && <fieldset><legend>The whole site</legend>
            <Text label="Name of the venue" value={v.name} max={80} set={(name) => put({ name })} />
            <div className="grid"><Num label="Wide" unit="feet" value={v.w} set={(w) => put({ w })} min={Math.max(40, ...v.areas.map((a) => a.x + a.w), ...v.doors.map((x) => x.x))} max={5000} /><Num label="Deep" unit="feet" value={v.h} set={(h) => put({ h })} min={Math.max(40, ...v.areas.map((a) => a.y + a.h), ...v.doors.map((x) => x.y))} max={5000} /><Num label="Levels" value={v.levels} set={(levels) => put({ levels })} min={1} max={20} /></div>
            <Tick value={v.indoor} set={(indoor) => put({ indoor })}>The event is indoors</Tick>
            <label className="field"><span>Picture of the site to draw on</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setError(""); const b = new FormData(); b.set("file", f); try { put({ picture: (await send<{ file: { id: string } }>("/api/files", b)).file.id }); } catch (x) { setError((x as Error).message); } e.target.value = ""; }} /><small>A floor plan or a map, straight from above. PNG, JPEG or WebP.</small></label>
            {v.picture && <button type="button" className="quiet" onClick={() => put({ picture: null })}>Take the picture away</button>}</fieldset>}
          <fieldset><legend>Use this drawing again</legend><p><button type="button" className="secondary" disabled={!v.name.trim()} onClick={async () => { setKeep(""); try { await send("/api/venues", { venue: v }); setKeep(`Kept as ${v.name}. You can choose it for your next event.`); } catch (e) { setKeep((e as Error).message); } }}>Keep it in your venues</button></p><p role="status">{keep}</p></fieldset>
        </aside>
      </div>
    </>
  );
}
