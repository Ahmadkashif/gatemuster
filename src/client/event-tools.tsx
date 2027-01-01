"use client";
import { useState } from "react";
import type { EventView } from "@/product/view";
import { Sheet, Text } from "./bits";
import { send } from "./send";
/** Copies an event to another day, or removes it. `ask` says who can remove it, when this person can't. */
export function EventTools({ id, name, ask }: { id: string; name: string; ask: string | null }) {
  const [open, setOpen] = useState(false), [date, setDate] = useState(""), [sure, setSure] = useState(false), [error, setError] = useState("");
  const run = async (f: () => Promise<string>) => { setError(""); try { window.location.assign(await f()); } catch (e) { setError((e as Error).message); } };
  return <><button type="button" className="quiet" onClick={() => setOpen(true)}>More<span className="sr"> for {name}</span></button>{open && <Sheet title={name} close={() => { setOpen(false); setSure(false); }}>
    <form className="stack boxed" onSubmit={(e) => { e.preventDefault(); void run(async () => `/app/events/${(await send<{ view: EventView }>("/api/events", { copy: id, date })).view.id}`); }}><h3>Copy to another day</h3><p>The drawing, the crowd, your changes and the orders come along. The roster stays empty.</p><Text label="Date" type="date" value={date} set={setDate} required /><button type="submit">Copy the event</button></form>
    <div className="stack boxed"><h3>Remove</h3>{ask ? <p>{ask}</p> : <><p>This deletes the plan, its approvals, the roster and the log. Download what you want to keep first.</p>{sure ? <div className="buttons"><button type="button" className="danger" onClick={() => run(async () => { await send(`/api/events/${id}`, {}, "DELETE"); return "/app"; })}>Remove {name}</button><button type="button" className="quiet" onClick={() => setSure(false)}>Keep it</button></div> : <button type="button" className="secondary" onClick={() => setSure(true)}>Remove this event</button>}</>}</div>
    <p role="alert" className="error">{error}</p></Sheet>}</>;
}
