"use client";
import Link from "next/link";
import { useState } from "react";
import { clock, type Shift } from "@/engine";
import { problems, warnings, messageFor } from "@/product/roster";
import { answerKey, type Busy, dateText, type EventView, type Guard, planOf, plural, postName, shiftName, span, stamp } from "@/product/view";
import { Copy, Tick, useEvent } from "./bits";
import { EventHead } from "./event-head";

export function PeopleDesk({ first, guards, busy, tz, company, sample }: { first: EventView; guards: Guard[]; busy: Busy[]; tz: string; company: string; sample: boolean }) {
  const desk = useEvent(first), { view: v } = desk, d = v.doc, p = planOf(d), all = warnings(d, p, guards, busy), [reason, setReason] = useState(""), [email, setEmail] = useState(!sample), [only, setOnly] = useState(false);
  const name = (id: string) => guards.find((g) => g.id === id)?.name ?? "Removed", n = p.to - p.from, key = new Map<string, string>(), file = (as: string) => `/api/events/${v.id}/file?as=${as}`;
  const answer = (g: string) => { const said = guards.find((x) => x.id === g)?.answers[v.id]; if (!said) return null; if (!key.has(g)) key.set(g, answerKey({ doc: d, plan: p }, g)); return said.key === key.get(g) ? said.ok : null; };
  const rows = [...p.shifts].sort((a, b) => a.from - b.from || a.role.localeCompare(b.role) || Number(a.id.split("-")[1]) - Number(b.id.split("-")[1])), open = p.shifts.filter((s) => !d.roster[s.id]).length;
  const noMail = [...new Set(Object.values(d.roster))].filter((g) => !guards.find((x) => x.id === g)?.email);
  if (!guards.length) return <><EventHead desk={desk} /><div className="empty"><h2>Your list of guards is empty</h2><p>Add the people who work for you. Then we suggest who is free and qualified for each of the {p.shifts.length} shifts.</p><Link className="button" href="/app/guards">Add your guards</Link></div></>;
  const row = (s: Shift) => {
    const g = d.roster[s.id] ?? "", mine = all.filter((w) => w.shift === s.id), at = mine.length > 0;
    return (
      <li key={s.id} className={at ? "shift bad" : g ? "shift" : "shift open"}>
        <div className="shift-time"><strong>{span(s)}</strong><small>{s.role === "lead" ? "Supervisor" : "Guard"}</small></div>
        <div className="shift-where"><div className="shift-bar" aria-hidden="true" style={{ marginLeft: `${((s.from - p.from) / Math.max(n, s.to - p.from)) * 100}%`, width: `${((s.to - s.from) / Math.max(n, s.to - p.from)) * 100}%` }}>{s.stays.map((y) => <i key={y.from} data-at={y.post === "break" || y.post === "relief" ? y.post : undefined} style={{ flexGrow: y.to - y.from }} />)}</div><small>{s.stays.map((y) => `${clock(y.from)} ${postName(p, y.post)}`).join(", ")}</small></div>
        <div className="shift-who"><select aria-label={`Who works ${span(s)}, ${shiftName(p, s)}`} value={g} disabled={desk.busy} onChange={(e) => desk.change({ do: "assign", shift: s.id, guard: e.target.value || null })}>
          <option value="">Open</option>{(() => { const ok: Guard[] = [], not: Guard[] = []; for (const x of guards) (x.id === g || !problems(d, p, s, x, busy).length ? ok : not).push(x); return <><optgroup label="Free and qualified">{ok.map((x) => <option key={x.id} value={x.id}>{x.name}{x.trained ? ", crowd manager" : ""}</option>)}</optgroup><optgroup label="With a problem">{not.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup></>; })()}</select>
          {g && <small className={answer(g) === false ? "error" : undefined}>{answer(g) === null ? (v.sent ? "No answer yet" : "Not told yet") : answer(g) ? "Said yes" : "Said no"}</small>}</div>
        {mine.map((w) => <p key={w.text} className="error">{w.text}</p>)}
      </li>
    );
  };
  return (
    <>
      <EventHead desk={desk} />
      <div className="people">
        <section aria-labelledby="shifts">
          <div className="row"><h2 id="shifts">{open ? `${open} of ${p.shifts.length} shifts are open` : `All ${p.shifts.length} shifts have a name`}</h2><Tick value={only} set={setOnly}>Only open shifts and problems</Tick></div>
          <p className="buttons"><button type="button" disabled={!open || desk.busy} onClick={() => desk.change({ do: "fill" })}>Suggest people for open shifts</button><button type="button" className="quiet" disabled={desk.busy || open === p.shifts.length} onClick={() => desk.change({ do: "clear" })}>Clear the roster</button></p>
          <p><small>We suggest people who are free that day, whose license is valid, and supervisors for supervisor shifts. Nobody already on the roster is moved.</small></p>
          {d.loose.length > 0 && <p className="note">The plan changed and these people lost their shift: {d.loose.map(name).join(", ")}. Give them another one or tell them.</p>}
          <ol className="shifts">{rows.filter((s) => !only || !d.roster[s.id] || all.some((w) => w.shift === s.id) || answer(d.roster[s.id]) === false).map(row)}</ol>
        </section>
        <aside className="send" aria-labelledby="send">
          <h2 id="send">{v.sentSame ? "The guards have this roster" : "Send it to the guards"}</h2>
          {v.sent && <p>Roster {v.sent.number}, sent by {v.sent.by} on {stamp(v.sent.at, tz)}.{v.sent.reason && <> Reason: {v.sent.reason}</>}</p>}
          {v.sent && !v.sentSame && <p className="note">You have changed it since. Their pages still show roster {v.sent.number}.</p>}
          {all.filter((w) => !w.shift).map((w) => <p key={w.text} className="warn">{w.text}</p>)}
          {!v.sentSame && (!v.same ? <p>First somebody approves the plan. <Link href={`/app/events/${v.id}#approve`}>Go to the plan</Link></p> : d.status !== "won" ? <p>First mark this job as won, at the top of the page.</p> : (
            <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (!(await desk.post({ ask: "send", reason, email }))) setReason(""); }}>
              {all.length > 0 && <label className="field"><span>Why you send it with {plural(all.length, "warning")}</span><textarea rows={2} required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
              {!sample && <Tick value={email} set={setEmail}>Email everyone whose shift is new or changed</Tick>}
              {!sample && email && noMail.length > 0 && <small>No email address: {noMail.map(name).join(", ")}. Copy their message below.</small>}
              {sample && <small>This is a sample, so no email goes out. The guards' pages work.</small>}
              <button type="submit" disabled={desk.busy}>Send roster {(v.sent?.number ?? 0) + 1}</button>
            </form>))}
          <p className="stack"><a className="button secondary" href={file("crew")} target="_blank">Crew sheet to print<span className="sr"> (PDF, opens in a new tab)</span></a><a href={file("roster")}>Roster as a spreadsheet</a></p>
          {Object.keys(d.roster).length > 0 && <details><summary>Messages to copy</summary><ul className="messages">{rows.filter((s) => d.roster[s.id]).map((s) => <li key={s.id}><strong>{name(d.roster[s.id])}</strong> <Copy label={`Copy the message for ${name(d.roster[s.id])}`} text={messageFor(company, d, p, s, dateText(d.date))}>Copy message</Copy></li>)}</ul></details>}
        </aside>
      </div>
    </>
  );
}
