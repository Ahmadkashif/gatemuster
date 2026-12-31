"use client";
import { useEffect, useState } from "react";
import { type Event, START, type Venue, VENUES } from "@/engine";
import type { EventView } from "@/product/view";
import { Text } from "./bits";
import { FactsFields } from "./facts";
import { Ground } from "./ground";
import { send } from "./send";

const START_AT = { street: { ...START, crowd: 2000, shape: "day", doors: 40, start: 40, end: 64, search: "ticket" }, field: START, hall: { ...START, crowd: 400, doors: 70, start: 74, end: 88 } } satisfies Record<string, Event>;
export function NewEvent({ venues, venue }: { venues: { id: string; name: string; venue: Venue }[]; venue?: string }) {
  const [from, setFrom] = useState(venues.some((v) => v.id === venue) ? venue! : "street"), [x, set] = useState({ name: "", date: "", client: "", site: "" }), [facts, setFacts] = useState<Event>(START_AT.street), [touched, setTouched] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false), [tz, setTz] = useState("America/New_York");
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  const choose = (id: string) => { setFrom(id); if (!touched && id in START_AT) setFacts(START_AT[id as keyof typeof START_AT]); };
  const all = [...Object.entries(VENUES).map(([id, v]) => ({ id, name: v.name, venue: v, note: "Example shape, change it as you like" })), ...venues.map((v) => ({ ...v, note: "From your venues" }))];
  return (
    <form className="stack new-event" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setError("");
      try { const { view } = await send<{ view: EventView }>("/api/events", { ...x, tz, facts, from: from in START_AT ? { shape: from } : { venue: from } }); window.location.assign(`/app/events/${view.id}`); } catch (y) { setError((y as Error).message); setBusy(false); }
    }}>
      <fieldset><legend>What and when</legend><div className="grid"><Text label="Event" value={x.name} set={(name) => set({ ...x, name })} required /><Text label="Date" type="date" value={x.date} set={(date) => set({ ...x, date })} required /><Text label="Client (you can leave this empty)" value={x.client} set={(client) => set({ ...x, client })} /><Text label="Address of the site (you can leave this empty)" max={160} value={x.site} set={(site) => set({ ...x, site })} /></div></fieldset>
      <fieldset><legend>The shape of the site</legend><p>Take the one that is closest. You move the gates and areas in the next step.</p><div className="shapes">{all.map((v) => <label key={v.id} className="shape"><input type="radio" name="shape" checked={from === v.id} onChange={() => choose(v.id)} /><Ground venue={v.venue} label="" names={false} /><strong>{v.name}</strong><small>{v.note}</small></label>)}</div></fieldset>
      <fieldset><legend>The crowd</legend><FactsFields value={facts} set={(f) => { setFacts(f); setTouched(true); }} /></fieldset>
      <p role="alert" className="error">{error}</p><button type="submit" className="big" disabled={busy}>Make the plan</button>
    </form>
  );
}
