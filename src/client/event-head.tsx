"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { dateText, type Status } from "@/product/view";
import { type Desk, Sheet, Text } from "./bits";

const STATUS: Record<Status, string> = { bid: "A bid", won: "Won", lost: "Lost" };
/** The top of every page of one event: what it is, where it stands, undo and the pages. */
export function EventHead({ desk }: { desk: Desk }) {
  const { view: v, error, busy, post, change, say } = desk, d = v.doc, path = usePathname(), root = `/app/events/${v.id}`, [edit, setEdit] = useState(false), [log, setLog] = useState(false);
  const tabs = [["", "Plan"], ["/venue", "Drawing"], ["/bid", "Bid"], ["/people", "People"], ["/night", "On the day"]];
  return (
    <>
      <div className="event-head">
        <div><h1>{d.name}</h1><p>{dateText(d.date)}{d.site && `, ${d.site}`}{d.client && `. For ${d.client}`}. <button type="button" className="link" onClick={() => setEdit(true)}>Change details</button></p></div>
        <div className="event-state">
          <label className="field inline"><span>This job is</span><select value={d.status} disabled={busy} onChange={(e) => change({ do: "info", name: d.name, date: d.date, client: d.client, site: d.site, status: e.target.value })}>{Object.entries(STATUS).map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></label>
          <button type="button" className="secondary small" disabled={!v.undo || busy} onClick={() => post({ ask: "undo" })} title={v.undo ?? undefined}>Undo<span className="sr">{v.undo ? `: ${v.undo}` : ""}</span></button>
          <button type="button" className="quiet" onClick={() => setLog(true)}>Changes</button>
        </div>
      </div>
      <nav className="tabs" aria-label="This event">{tabs.map(([to, name]) => <Link key={to} href={root + to} aria-current={path === root + to ? "page" : undefined}>{name}</Link>)}</nav>
      <p role="alert" className="error bar">{error}{error && <button type="button" className="quiet" onClick={() => say("")}>Close</button>}</p>
      {edit && <Details desk={desk} close={() => setEdit(false)} />}
      {log && <Sheet title="Changes to this event" close={() => setLog(false)}>{v.steps.length ? <ol className="log">{v.steps.map((s) => <li key={s.at + s.label} className={s.undone ? "undone" : undefined}><strong>{s.label}</strong><small>{s.by}, {new Date(s.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}{s.undone && ". Undone"}</small></li>)}</ol> : <p>Nothing has been changed since this event was added.</p>}</Sheet>}
    </>
  );
}
function Details({ desk, close }: { desk: Desk; close: () => void }) {
  const d = desk.view.doc, [x, set] = useState({ name: d.name, date: d.date, client: d.client, site: d.site });
  return (
    <Sheet title="Details of this event" close={close}>
      <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!(await desk.change({ do: "info", ...x, status: d.status }))) close(); }}>
        <Text label="Event" value={x.name} set={(name) => set({ ...x, name })} required /><Text label="Date" type="date" value={x.date} set={(date) => set({ ...x, date })} required />
        <Text label="Client" value={x.client} set={(client) => set({ ...x, client })} /><Text label="Address of the site" value={x.site} max={160} set={(site) => set({ ...x, site })} hint="Your guards see this on their page." />
        <p role="alert" className="error">{desk.error}</p><button type="submit" disabled={desk.busy}>Save details</button>
      </form>
    </Sheet>
  );
}
