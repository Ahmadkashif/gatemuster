"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { GuardFacts } from "@/product/company";
import { dayText, type Guard } from "@/product/view";
import { ShareLink } from "./account-forms";
import { Sheet, Text, Tick } from "./bits";
import { readList } from "./paste";
import { send } from "./send";

const EMPTY: GuardFacts = { name: "", phone: "", email: "", lead: false, trained: false, licenseEnds: null };
type Link = { url: string; expiresAt: string; openedAt: string | null } | null;
export function Guards({ guards, links, today, soon }: { guards: Guard[]; links: Record<string, Link>; today: string; soon: string }) {
  const router = useRouter(), [open, setOpen] = useState<Guard | "new" | "paste" | null>(guards.length ? null : null), [find, setFind] = useState("");
  const list = guards.filter((g) => g.name.toLowerCase().includes(find.toLowerCase())), close = () => { setOpen(null); router.refresh(); };
  return (
    <>
      <div className="buttons"><button type="button" onClick={() => setOpen("new")}>Add a guard</button><button type="button" className="secondary" onClick={() => setOpen("paste")}>Paste a list</button></div>
      {guards.length === 0 ? <div className="empty"><h2>Nobody is on your list yet</h2><p>Add guards one by one, or paste the list you already have in a spreadsheet: name, phone, email. Then we can suggest who works where.</p></div> : <>
        {guards.length > 12 && <Text label="Find a guard" value={find} set={setFind} />}
        <ul className="guards">{list.map((g) => { const ended = g.licenseEnds && g.licenseEnds < today, ends = g.licenseEnds && !ended && g.licenseEnds < soon; return <li key={g.id}><button type="button" className="guard" onClick={() => setOpen(g)}><strong>{g.name}</strong><small>{[g.lead && "Supervisor", g.trained && "Trained crowd manager"].filter(Boolean).join(", ") || "Guard"}</small><small>{g.phone || "No phone number"}</small>{ended ? <small className="error">License ended {dayText(g.licenseEnds!)}</small> : ends ? <small className="warn">License ends {dayText(g.licenseEnds!)}</small> : null}</button></li>; })}</ul>
        {!list.length && <p>Nobody on your list has that name.</p>}
      </>}
      {open === "paste" && <Paste close={close} />}
      {open && open !== "paste" && <One key={open === "new" ? "new" : open.id} guard={open === "new" ? null : open} link={open === "new" ? null : links[open.id] ?? null} close={close} />}
    </>
  );
}
function One({ guard, link, close }: { guard: Guard | null; link: Link; close: () => void }) {
  const [x, set] = useState<GuardFacts>(guard ? { name: guard.name, phone: guard.phone, email: guard.email, lead: guard.lead, trained: guard.trained, licenseEnds: guard.licenseEnds } : EMPTY), [error, setError] = useState(""), [busy, setBusy] = useState(false), [sure, setSure] = useState(false);
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setError(""); try { await f(); close(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return (
    <Sheet title={guard ? guard.name : "Add a guard"} close={close}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void run(() => (guard ? send(`/api/guards/${guard.id}`, x, "PATCH") : send("/api/guards", { guards: [x] }))); }}>
        <Text label="Name" value={x.name} max={80} set={(name) => set({ ...x, name })} required />
        <div className="grid"><Text label="Phone" type="tel" value={x.phone} max={40} set={(phone) => set({ ...x, phone })} /><Text label="Email" type="email" value={x.email} max={200} set={(email) => set({ ...x, email })} /></div>
        <Text label="Guard license ends" type="date" value={x.licenseEnds ?? ""} set={(t) => set({ ...x, licenseEnds: t || null })} hint="Leave empty if they need none. We do not check the license itself." />
        <Tick value={x.lead} set={(lead) => set({ ...x, lead })}>Can work as a supervisor</Tick><Tick value={x.trained} set={(trained) => set({ ...x, trained })}>Trained as a crowd manager, and you have seen the certificate</Tick>
        <p role="alert" className="error">{error}</p>
        <div className="buttons"><button type="submit" disabled={busy}>{guard ? "Save" : "Add to the list"}</button>{guard && !sure && <button type="button" className="quiet" onClick={() => setSure(true)}>Remove from the list</button>}</div>
        {guard && sure && <p className="note">This frees their shifts in coming events. Rosters that were sent keep the name. <button type="button" className="danger small" disabled={busy} onClick={() => run(() => send(`/api/guards/${guard.id}`, {}, "DELETE"))}>Remove {guard.name}</button></p>}
      </form>
      {guard && <section className="stack boxed"><h3>Their own page</h3><p>It shows their shifts, their posts on the drawing and their orders, and lets them say yes or no. It needs no account and shows nobody else.</p><ShareLink kind="guard" id={guard.id} link={link} /></section>}
    </Sheet>
  );
}
function Paste({ close }: { close: () => void }) {
  const [text, setText] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), read = readList(text);
  return (
    <Sheet title="Paste a list of guards" close={close}>
      <form className="stack" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { await send("/api/guards", { guards: read.guards }); if (read.unread.length) { setText(read.unread.join("\n")); setBusy(false); } else close(); } catch (x) { setError((x as Error).message); setBusy(false); } }}>
        <label className="field"><span>One person on each line</span><textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Dana Fox, 555-0110, dana@example.com\nEli Park, 555-0111, supervisor"} /><small>Name first, then phone, email and the date the license ends, in any order. Add the word supervisor or crowd manager where it is true.</small></label>
        {read.guards.length > 0 && <div className="wide" tabIndex={0} role="region" aria-label="What we read"><table className="preview"><caption>We read {read.guards.length}</caption><thead><tr><th scope="col">Name</th><th scope="col">Phone</th><th scope="col">Email</th><th scope="col">License ends</th><th scope="col">Can be</th></tr></thead><tbody>{read.guards.map((g, i) => <tr key={i}><td>{g.name}</td><td>{g.phone}</td><td>{g.email}</td><td>{g.licenseEnds && dayText(g.licenseEnds)}</td><td>{[g.lead && "Supervisor", g.trained && "Crowd manager"].filter(Boolean).join(", ") || "Guard"}</td></tr>)}</tbody></table></div>}
        {read.unread.length > 0 && <p className="note">We could not read {read.unread.length === 1 ? "this line" : "these lines"}, so {read.unread.length === 1 ? "it stays" : "they stay"} in the box: {read.unread.join(" / ")}</p>}
        <p role="alert" className="error">{error}</p><button type="submit" disabled={busy || !read.guards.length}>Add {read.guards.length || ""} {read.guards.length === 1 ? "guard" : "guards"}</button>
      </form>
    </Sheet>
  );
}
