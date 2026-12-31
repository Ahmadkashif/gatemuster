"use client";
import { useState } from "react";
import { type Event, FIGURES, type Figures, PLACES, type Rates, SEARCH, SHAPES } from "@/engine";
import { Dollars, Num, Text, Tick, Time } from "./bits";

const LEVELS = Object.keys(SEARCH) as (keyof typeof SEARCH)[];
/** What the planner knows about the event. Everything else is counted from this. */
export function FactsFields({ value: e, set }: { value: Event; set: (e: Event) => void }) {
  const put = (x: Partial<Event>) => set({ ...e, ...x });
  return (
    <div className="grid">
      <Num label="People expected" value={e.crowd} set={(crowd) => put({ crowd })} min={20} max={50000} hint="The most you sell or allow, not the average." />
      <Time label="Doors open" value={e.doors} set={(doors) => put({ doors, start: Math.max(doors, e.start), end: Math.max(doors + 4, e.end) })} />
      <Time label={e.shape === "day" ? "Program starts" : "Event starts"} value={e.start} set={(start) => put({ start, end: Math.max(start + 1, e.end) })} from={e.doors} to={e.doors + 48} />
      <Time label="Event ends" value={e.end} set={(end) => put({ end, barEnd: Math.min(end, e.barEnd) })} from={Math.max(e.start + 1, e.doors + 4)} to={Math.min(128, e.doors + 72)} />
      <label className="field"><span>How people arrive</span><select value={e.shape} onChange={(x) => put({ shape: x.target.value as Event["shape"] })}>{Object.entries(SHAPES).map(([id, s]) => <option key={id} value={id}>{s.name}</option>)}</select><small>{SHAPES[e.shape].note}</small></label>
      <label className="field"><span>Check at the gates</span><select value={e.search} onChange={(x) => put({ search: x.target.value as Event["search"] })}>{LEVELS.map((id) => <option key={id} value={id}>{SEARCH[id]}</option>)}</select></label>
      <Num label="Longest wait you accept" unit="minutes" value={e.maxWait} set={(maxWait) => put({ maxWait })} min={2} max={60} />
      <label className="field"><span>Where the rules come from</span><select value={e.place ?? ""} onChange={(x) => put({ place: (x.target.value || null) as Event["place"] })}><option value="">Another place, we know no rule for it</option>{Object.values(PLACES).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><small>{e.place ? PLACES[e.place].source : "We only list places whose official text we have read. Elsewhere, ask the fire official and add the number as a post of your own."}</small></label>
      <div className="ticks"><Tick value={e.alcohol} set={(alcohol) => put({ alcohol, barEnd: Math.min(e.end, Math.max(e.doors + 1, e.barEnd)) })}>Alcohol is served</Tick><Tick value={e.worship} set={(worship) => put({ worship })}>The place is used only for worship</Tick></div>
      {e.alcohol && <Time label="Last drink" value={e.barEnd} set={(barEnd) => put({ barEnd })} from={e.doors + 1} to={e.end} />}
    </div>
  );
}
export function RuleNote({ facts, trained, guards }: { facts: Event; trained: number; guards: number | null }) {
  const p = facts.place && PLACES[facts.place];
  if (!p) return <p className="rule-note"><strong>No rule is counted.</strong> You have not chosen a place we have read. Ask the fire official what they want, and add it as a post of your own.</p>;
  return (
    <div className="rule-note"><p><strong className="mark-rule">Rule</strong> {trained ? `${trained} trained crowd managers for this event, from the doors to the end.` : guards ? "" : "This text asks for no set number at this event."}{guards ? ` At least ${guards} guards.` : ""}</p>
      <details><summary>What the text says</summary><ul>{p.says.map((s) => <li key={s}>{s}</li>)}<li>{p.ask}</li></ul><p><a href={p.url} target="_blank" rel="noreferrer">{p.source}<span className="sr"> (opens in a new tab)</span></a>, read on {p.read}.</p></details></div>
  );
}
/** Our planning figures. The planner can set each one. */
export function FiguresFields({ value: f, set }: { value: Figures; set: (f: Figures) => void }) {
  const put = (x: Partial<Figures>) => set({ ...f, ...x });
  return (
    <div className="stack">
      <p>None of these is a rule. They are where our count starts, so set them to what you know from your own events.</p>
      <fieldset><legend>At the gates</legend><div className="grid">{LEVELS.map((id) => <div key={id} className="both"><Num label={`${SEARCH[id]}: seconds for each person`} value={f.seconds[id]} set={(n) => put({ seconds: { ...f.seconds, [id]: n } })} min={2} max={300} /><Num label={`${SEARCH[id]}: guards in each line`} value={f.perLane[id]} set={(n) => put({ perLane: { ...f.perLane, [id]: n } })} min={1} max={6} /></div>)}</div></fieldset>
      <fieldset><legend>In the crowd</legend><div className="grid">
        <Num label="People inside for each walking guard" value={f.roam} set={(roam) => put({ roam })} min={20} max={2000} />
        <Num label="The same, with alcohol" value={f.roamAlcohol} set={(roamAlcohol) => put({ roamAlcohol })} min={20} max={2000} />
        <Num label="Guards at each exit" value={f.exit} set={(exit) => put({ exit })} max={10} /><Num label="At each exit when people leave" value={f.exitEnd} set={(exitEnd) => put({ exitEnd })} max={20} />
        <Num label="Guards at each bar" value={f.bar} set={(bar) => put({ bar })} max={10} /><Num label="Feet of platform front for each guard" value={f.stage} set={(stage) => put({ stage })} min={4} max={200} />
        <Num label="Guards at each staff door" value={f.backstage} set={(backstage) => put({ backstage })} max={10} /><Num label="Guards in each parking area" value={f.parking} set={(parking) => put({ parking })} max={20} />
        <Num label="Guards for each supervisor" value={f.perSupervisor} set={(perSupervisor) => put({ perSupervisor })} min={3} max={50} />
      </div></fieldset>
      <fieldset><legend>Shifts</legend><div className="grid">
        <Num label="Hours before the doors" step={0.25} value={f.before / 4} set={(n) => put({ before: Math.round(n * 4) })} max={4} /><Num label="Hours after the end" step={0.25} value={f.after / 4} set={(n) => put({ after: Math.round(n * 4) })} max={4} />
        <Num label="Shortest shift you pay" unit="hours" step={0.25} value={f.shortest / 4} set={(n) => put({ shortest: Math.round(n * 4) })} min={1} max={12} /><Num label="Longest shift" unit="hours" step={0.25} value={f.longest / 4} set={(n) => put({ longest: Math.round(n * 4) })} min={4} max={16} />
        <Num label="A break in shifts longer than" unit="hours" step={0.25} value={f.breakAfter / 4} set={(n) => put({ breakAfter: Math.round(n * 4) })} min={4} max={16} /><Num label="Length of the break" unit="minutes" value={f.breakSlots * 15} set={(n) => put({ breakSlots: Math.max(1, Math.round(n / 15)) })} min={15} max={60} />
      </div><small>Laws on breaks and shifts differ by state. Set these to what applies to you.</small></fieldset>
      <button type="button" className="quiet" onClick={() => set(FIGURES)}>Back to our starting figures</button>
    </div>
  );
}
export const NO_RATES: Rates = { pay: { guard: 1800, lead: 2300 }, bill: { guard: 3000, lead: 3800 }, onTop: 15, extras: [] };
export function RatesFields({ value: r, set, extras = true }: { value: Rates; set: (r: Rates) => void; extras?: boolean }) {
  const put = (x: Partial<Rates>) => set({ ...r, ...x });
  return (
    <div className="stack">
      <div className="grid">
        <Dollars label="You bill, each guard hour" value={r.bill.guard} set={(n) => put({ bill: { ...r.bill, guard: n } })} min={1} max={1000} /><Dollars label="You bill, each supervisor hour" value={r.bill.lead} set={(n) => put({ bill: { ...r.bill, lead: n } })} min={1} max={1000} />
        <Dollars label="You pay, each guard hour" value={r.pay.guard} set={(n) => put({ pay: { ...r.pay, guard: n } })} min={1} max={1000} /><Dollars label="You pay, each supervisor hour" value={r.pay.lead} set={(n) => put({ pay: { ...r.pay, lead: n } })} min={1} max={1000} />
        <Num label="Taxes and insurance on top of pay" unit="%" step={0.1} value={r.onTop} set={(onTop) => put({ onTop })} max={100} />
      </div>
      {extras && <fieldset><legend>Other costs, billed at cost</legend>
        {r.extras.map((x, i) => <div key={i} className="extra"><Text label="What" value={x.name} max={60} set={(name) => put({ extras: r.extras.map((y, k) => (k === i ? { ...y, name } : y)) })} /><Dollars label="Amount" value={x.cents} set={(cents) => put({ extras: r.extras.map((y, k) => (k === i ? { ...y, cents } : y)) })} /><button type="button" className="quiet" onClick={() => put({ extras: r.extras.filter((_, k) => k !== i) })}>Remove<span className="sr"> {x.name || "this cost"}</span></button></div>)}
        <button type="button" className="secondary small" onClick={() => put({ extras: [...r.extras, { name: "", cents: 0 }] })}>Add a cost</button></fieldset>}
    </div>
  );
}
/** Fields in a box that are saved together. */
export function useDraft<T>(value: T) { const [d, set] = useState(value); return { d, set, dirty: JSON.stringify(d) !== JSON.stringify(value) }; }
