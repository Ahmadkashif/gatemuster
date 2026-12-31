"use client";
import { useState } from "react";
import { clock, type Event, type Plan, type Post, ruleFor, SEARCH, SHAPES } from "@/engine";
import { type Doc, type EventView, findingsOf, hours, planOf, plural, type Scene, sceneOf, slotText, span, stamp } from "@/product/view";
import { type Desk, Num, pictureOf, Sheet, Text, Time, useEvent } from "./bits";
import { EventHead } from "./event-head";
import { FactsFields, FiguresFields, RuleNote, useDraft } from "./facts";
import { Ground } from "./ground";

export const describe = (d: Doc, p: Plan, s: Scene, slot: number) => `${d.venue.name} from above at ${clock(slot)}. ${plural(s.inside, "person", "people")} inside. ${p.gates.map((g) => `${g.name}: ${s.at[g.id] ?? 0} guards, ${s.lines[g.id] ?? 0} people in line`).join(". ")}.`;
/** The busiest moment at the gates is where a planner looks first. */
export const firstLook = (p: Plan, doors: number) => { let best = doors, most = -1; for (let k = 0; k < p.to - p.from; k++) { const n = p.gates.reduce((s, g) => s + (g.lanes[p.from + k - doors] ?? 0), 0); if (n > most) { most = n; best = p.from + k; } } return best; };
const MARK = { rule: ["mark-rule", "Rule"], figure: ["mark-figure", "Planning figure"], yours: ["mark-yours", "Your change"] } as const;
const Marks = ({ post }: { post: Post }) => <>{[...new Set(post.why.map((w) => w.kind))].map((k) => <span key={k} className={MARK[k][0]}>{MARK[k][1]}</span>)}</>;

export function Bars({ need, from, slot, max }: { need: number[]; from: number; slot: number; max: number }) {
  return <svg className="bars" viewBox={`0 0 ${need.length} 10`} preserveAspectRatio="none" aria-hidden="true">{need.map((n, k) => n > 0 && <rect key={k} x={k} y={10 - (n / max) * 10} width="1.02" height={(n / max) * 10} className={k === slot - from ? "bar-now" : "bar"} />)}</svg>;
}
/** The clock of the event: people inside and people on duty, with a handle to move through the day. */
export function Clock({ plan: p, slot, set, now }: { plan: Plan; slot: number; set: (n: number) => void; now?: number | null }) {
  const n = p.to - p.from, k = slot - p.from, top = Math.max(1, ...p.present), on = p.onDuty.slice(0, n), most = Math.max(1, ...on);
  const marks = Array.from({ length: n + 1 }, (_, i) => p.from + i).filter((t) => t % (n > 44 ? 12 : 8) === 0);
  return (
    <div className="clock">
      <div className="clock-row"><span>Inside</span><svg viewBox={`0 0 ${n} 10`} preserveAspectRatio="none" aria-hidden="true"><path className="clock-crowd" d={`M0 10${p.present.map((x, i) => `L${i + 0.5} ${10 - (x / top) * 9.5}`).join("")}L${n} 10Z`} /><rect x={k} width="1" height="10" className="clock-now" /></svg><b>{Math.round(p.present[k] ?? 0).toLocaleString("en-US")}</b></div>
      <div className="clock-row"><span>On duty</span><svg viewBox={`0 0 ${n} 10`} preserveAspectRatio="none" aria-hidden="true">{on.map((x, i) => <rect key={i} x={i} y={10 - (x / most) * 9.5} width="1.02" height={(x / most) * 9.5} className={i === k ? "clock-on" : "clock-duty"} />)}</svg><b>{on[k] ?? 0}</b></div>
      <div className="clock-row"><span /><div className="clock-marks" aria-hidden="true">{marks.map((t) => <i key={t} style={{ left: `${((t - p.from) / n) * 100}%` }}>{clock(t).replace(":00", "")}</i>)}{now != null && now >= p.from && now < p.to && <i className="is-now" style={{ left: `${((now - p.from) / n) * 100}%` }}>Now</i>}</div><b /></div>
      <label className="clock-slide"><span className="sr">Time of the event</span><input type="range" min={p.from} max={p.to - 1} value={slot} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`${slotText(slot)}, ${p.present[k] ?? 0} people inside, ${on[k] ?? 0} on duty`} /></label>
    </div>
  );
}

export function PlanDesk({ first, tz }: { first: EventView; tz: string }) {
  const desk = useEvent(first), { view: v } = desk, d = v.doc, p = planOf(d), [at, setSlot] = useState(() => firstLook(p, d.facts.doors)), slot = Math.max(p.from, Math.min(p.to - 1, at));
  const [box, setBox] = useState<"facts" | "figures" | "own" | null>(null), [open, setOpen] = useState<string | null>(null);
  const scene = sceneOf(p, slot, d.facts), rule = ruleFor(d.facts, d.venue), post = p.posts.find((x) => x.id === open), max = Math.max(1, ...p.posts.flatMap((x) => x.need));
  const e = d.facts, k = slot - e.doors, chosen = post?.at ?? null;
  return (
    <>
      <EventHead desk={desk} />
      <div className="plan">
        <section className="plan-map" aria-label="The site">
          <p className="plan-facts"><strong>{e.crowd.toLocaleString("en-US")} people</strong> <span>Doors {clock(e.doors)}, {e.shape !== "day" && `start ${clock(e.start)}, `}end {clock(e.end)}. {SEARCH[e.search]}. {SHAPES[e.shape].name}.{e.alcohol && ` Alcohol until ${clock(e.barEnd)}.`}</span> <button type="button" className="secondary small" onClick={() => setBox("facts")}>Change the event</button></p>
          <div className="map-box"><Ground venue={d.venue} scene={scene} label={describe(d, p, scene, slot)} chosen={chosen} picture={pictureOf(d.venue)} pick={(id) => setOpen(p.posts.find((x) => x.at === id)?.id ?? null)} /><p className="map-time">{slotText(slot)}</p></div>
          <Clock plan={p} slot={slot} set={setSlot} />
          <ul className="gates">{p.gates.map((g) => { const m = (slot - e.doors) * 15 + 7, inTime = k >= 0 && m < g.wait.length; return <li key={g.id}><strong>{g.name}</strong> {inTime ? `${plural(g.lanes[k] ?? 0, "line")} open, ${Math.round(g.line[m])} waiting, ${Math.ceil(g.wait[m])} min` : "closed for entry"}<small>Longest wait in the plan: {g.worst >= 600 ? "nobody to let them in" : `${Math.ceil(g.worst)} min`}</small></li>; })}</ul>
        </section>
        <section className="plan-posts" aria-labelledby="posts">
          <div className="row"><h2 id="posts">Posts at {slotText(slot)}</h2><button type="button" className="secondary small" onClick={() => setBox("own")}>Add a post</button></div>
          <ul className="posts">{p.posts.map((x) => { const n = x.need[slot - p.from] ?? 0; return <li key={x.id}><button type="button" className="post" aria-current={open === x.id || undefined} onClick={() => setOpen(x.id)}><b className={x.role === "lead" ? "is-lead" : undefined}>{n}</b><span className="post-name">{x.name}<span className="post-marks"><Marks post={x} /></span></span><Bars need={x.need} from={p.from} slot={slot} max={max} /></button></li>; })}</ul>
          <p className="totals"><strong>{p.peak}</strong> at most on duty. <strong>{p.shifts.length}</strong> shifts, <strong>{hours(p.paid)}</strong> paid hours, breaks covered.</p>
          <button type="button" className="quiet" onClick={() => setBox("figures")}>Change the planning figures</button>
          <RuleNote facts={e} trained={p.trained} guards={rule?.guards ?? null} />
        </section>
        <Approve desk={desk} plan={p} tz={tz} />
      </div>
      {box === "facts" && <Facts desk={desk} close={() => setBox(null)} />}
      {box === "figures" && <FiguresSheet desk={desk} close={() => setBox(null)} />}
      {box === "own" && <OwnPost desk={desk} plan={p} slot={slot} close={() => setBox(null)} />}
      {post && <PostSheet key={post.id} desk={desk} plan={p} post={post} slot={slot} close={() => setOpen(null)} />}
    </>
  );
}
function Facts({ desk, close }: { desk: Desk; close: () => void }) {
  const { d, set } = useDraft<Event>(desk.view.doc.facts);
  return <Sheet title="The event" close={close}><form className="stack" onSubmit={async (x) => { x.preventDefault(); if (!(await desk.change({ do: "facts", facts: d }))) close(); }}><FactsFields value={d} set={set} /><p role="alert" className="error">{desk.error}</p><button type="submit" disabled={desk.busy}>Count the plan again</button></form></Sheet>;
}
function FiguresSheet({ desk, close }: { desk: Desk; close: () => void }) {
  const { d, set } = useDraft(desk.view.doc.figures);
  return <Sheet title="Planning figures for this event" close={close}><form className="stack" onSubmit={async (x) => { x.preventDefault(); if (!(await desk.change({ do: "figures", figures: d }))) close(); }}><FiguresFields value={d} set={set} /><p role="alert" className="error">{desk.error}</p><button type="submit" disabled={desk.busy}>Count the plan again</button></form></Sheet>;
}
function OwnPost({ desk, plan: p, slot, close }: { desk: Desk; plan: Plan; slot: number; close: () => void }) {
  const v = desk.view.doc.venue, [x, set] = useState({ name: "", at: "", role: "guard", count: 1, from: slot, to: p.to });
  return (
    <Sheet title="Add a post" close={close}><form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!(await desk.change({ do: "edit", edit: { own: crypto.randomUUID().slice(0, 8), ...x, at: x.at || null } }))) close(); }}>
      <Text label="Name of the post" value={x.name} max={40} set={(name) => set({ ...x, name })} required hint="For example: Finish line, First aid tent, Bus stop." />
      <div className="grid"><label className="field"><span>Where</span><select value={x.at} onChange={(e) => set({ ...x, at: e.target.value })}><option value="">Nowhere fixed</option>{[...v.areas, ...v.doors].map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="field"><span>Who</span><select value={x.role} onChange={(e) => set({ ...x, role: e.target.value })}><option value="guard">Guards</option><option value="lead">Supervisors</option></select></label>
        <Num label="How many" value={x.count} set={(count) => set({ ...x, count })} min={1} max={60} /><Time label="From" value={x.from} set={(from) => set({ ...x, from, to: Math.max(from + 1, x.to) })} from={p.from} to={p.to - 1} /><Time label="Until" value={x.to} set={(to) => set({ ...x, to })} from={x.from + 1} to={p.to} /></div>
      <p role="alert" className="error">{desk.error}</p><button type="submit" disabled={desk.busy}>Add this post</button>
    </form></Sheet>
  );
}
function PostSheet({ desk, plan: p, post, slot, close }: { desk: Desk; plan: Plan; post: Post; slot: number; close: () => void }) {
  const d = desk.view.doc, own = post.id.startsWith("own:"), [n, setN] = useState(Math.max(own ? 1 : 0, post.need[slot - p.from] ?? 0)), [from, setFrom] = useState(slot), [to, setTo] = useState(Math.min(p.to, slot + 1));
  const [order, setOrder] = useState(d.orders[post.id] ?? ""), [said, setSaid] = useState(""), changed = d.edits.some((e) => ("own" in e ? `own:${e.own}` : e.post) === post.id), max = Math.max(1, ...post.need), g = p.gates.find((x) => `gate:${x.id}` === post.id);
  const runs: { from: number; to: number; n: number }[] = []; post.need.forEach((x, k) => { const l = runs.at(-1); if (l && l.n === x) l.to++; else runs.push({ from: p.from + k, to: p.from + k + 1, n: x }); });
  const put = (all: boolean) => { const e = d.edits.find((x) => "own" in x && `own:${x.own}` === post.id), a = all ? p.from : from, z = all ? p.to : to; return desk.change({ do: "edit", edit: e && "own" in e ? { ...e, count: n, from: a, to: z } : { post: post.id, from: a, to: z, count: n } }); };
  return (
    <Sheet title={post.name} close={close}>
      <div className="stack">
        <Bars need={post.need} from={p.from} slot={slot} max={max} />
        <ul className="runs">{runs.map((r) => <li key={r.from}><b>{r.n}</b> {span(r)}</li>)}</ul>
        <h3>Why this many</h3>
        <ul className="why">{post.why.map((w) => <li key={w.text}><span className={MARK[w.kind][0]}>{MARK[w.kind][1]}</span> {w.text}</li>)}{g && <li>Longest wait at this gate with this plan: {g.worst >= 600 ? "nobody is there to let people in" : `${Math.ceil(g.worst)} minutes`}.</li>}</ul>
        <form className="stack boxed" onSubmit={async (e) => { e.preventDefault(); await put(false); }}>
          <h3>{own ? "Change this post" : "Change the number"}</h3>
          <div className="grid three"><Num label={post.role === "lead" ? "Supervisors" : "Guards"} value={n} set={setN} min={own ? 1 : 0} max={60} /><Time label="From" value={from} set={(x) => { setFrom(x); setTo(Math.max(x + 1, to)); }} from={p.from} to={p.to - 1} /><Time label="Until" value={to} set={setTo} from={from + 1} to={p.to} /></div>
          <div className="buttons"><button type="submit" disabled={desk.busy}>Change these hours</button><button type="button" className="secondary" disabled={desk.busy} onClick={() => put(true)}>Change the whole event</button>{changed && <button type="button" className="quiet" disabled={desk.busy} onClick={async () => { if (!(await desk.change({ do: "unedit", post: post.id }))) { if (own) close(); } }}>{own ? "Remove this post" : "Back to the plan"}</button>}</div>
        </form>
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!(await desk.change({ do: "order", post: post.id, text: order }))) setSaid("Saved."); }}>
          <label className="field"><span>Orders for this post</span><textarea rows={3} maxLength={600} value={order} onChange={(e) => { setOrder(e.target.value); setSaid(""); }} /><small>The guard who stands here reads this on their page.</small></label>
          <div className="buttons"><button type="submit" className="secondary" disabled={desk.busy}>Save orders</button><span role="status" className="good">{said}</span></div>
        </form>
        <p role="alert" className="error">{desk.error}</p>
      </div>
    </Sheet>
  );
}
function Approve({ desk, plan: p, tz }: { desk: Desk; plan: Plan; tz: string }) {
  const { view: v, busy } = desk, found = findingsOf(v.doc, p), [reason, setReason] = useState(""), a = v.approved;
  return (
    <section className="approve" aria-labelledby="approve">
      <h2 id="approve">{v.same ? "Approved" : "Approve this plan"}</h2>
      {found.length > 0 && <ul className="findings">{found.map((f) => <li key={f.text} className={f.kind}><span className={MARK[f.kind][0]}>{MARK[f.kind][1]}</span> {f.text}</li>)}</ul>}
      {v.same && a ? <p>Plan {a.number}, approved by {a.by} on {stamp(a.at, tz)}.{a.reason && <> Reason: {a.reason}</>}</p> : (
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!(await desk.post({ ask: "approve", reason }))) setReason(""); }}>
          <p>{a ? `The plan has changed since ${a.by} approved plan ${a.number}.` : "Nobody has approved this plan yet."} Your name and the time are kept with it. The count is a start: you know the site, and you decide.</p>
          {found.length > 0 && <label className="field"><span>Why you approve it with {plural(found.length, "open point")}</span><textarea rows={2} maxLength={500} required value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
          <button type="submit" disabled={busy}>Approve plan {(a?.number ?? 0) + 1}</button>
        </form>)}
    </section>
  );
}
