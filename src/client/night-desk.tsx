"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { clock, type Shift } from "@/engine";
import { type Approval, type EventView, type Frozen, type NightLine, plural, postName, sceneOf, shiftName, slotNow, slotText, span, timeOf } from "@/product/view";
import { Copy, pictureOf, Sheet, Text, useEvent } from "./bits";
import { EventHead } from "./event-head";
import { Form } from "./form";
import { Ground } from "./ground";
import { Clock, describe } from "./plan-desk";
import { send } from "./send";

const WORD = { in: "is here", out: "left", absent: "did not come", move: "moved to", note: "" };
export function NightDesk({ first, night, tz, phones }: { first: EventView; night: { sent: Approval; frozen: Frozen; lines: NightLine[] } | null; tz: string; phones: Record<string, string> }) {
  const desk = useEvent(first), [lines, setLines] = useState(night?.lines ?? []), [error, setError] = useState(""), [move, setMove] = useState<Shift | null>(null), [now, setNow] = useState<number | null>(null), [look, setLook] = useState<number | null>(null), [busy, setBusy] = useState(false);
  const date = night?.frozen.doc.date;
  useEffect(() => { if (!date) return; const tick = () => setNow(slotNow(tz, date)); tick(); const t = setInterval(tick, 30_000); return () => clearInterval(t); }, [tz, date]);
  // Several people can keep the log. Look for new lines every 20 seconds while the page is open.
  useEffect(() => { if (!night) return; const t = setInterval(async () => { if (!document.hidden) try { setLines((await send<{ lines: NightLine[] }>(`/api/events/${first.id}/night`, {}, "GET")).lines); } catch { /* the next try will do */ } }, 20_000); return () => clearInterval(t); }, [first.id, night]);
  if (!night) return <><EventHead desk={desk} /><div className="empty"><h2>The day starts with a roster</h2><p>When the roster has been sent, you check people in here, move them between posts and write down what happens.</p><Link className="button" href={`/app/events/${first.id}/people`}>Go to people</Link></div></>;
  const { doc: d, plan: p, people } = night.frozen;
  const put = async (body: object) => { setBusy(true); setError(""); try { setLines((await send<{ lines: NightLine[] }>(`/api/events/${first.id}/night`, body)).lines); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); } };
  const good = lines.filter((l) => !l.struck), last = (s: string, ...kinds: string[]) => good.filter((l) => l.shift === s && kinds.includes(l.kind)).at(-1);
  const state = (s: Shift) => last(s.id, "in", "out", "absent")?.kind ?? null, inTime = now !== null && now >= p.from - 24 && now <= p.to + 8, over = now !== null && now > p.to + 8;
  const slot = look ?? Math.max(p.from, Math.min(p.to - 1, now ?? d.facts.doors)), stay = (s: Shift) => s.stays.find((y) => y.from <= slot && slot < y.to), scene = sceneOf(p, slot, d.facts);
  const due = p.shifts.filter((s) => (over ? true : s.from <= (now ?? 0))), here = p.shifts.filter((s) => state(s) === "in"), missing = due.filter((s) => !state(s) && s.to > (now ?? 0)), named = (s: Shift) => people[d.roster[s.id]] ?? "Open shift";
  const away = p.shifts.filter((s) => state(s) === "absent").length;
  const order = (s: Shift) => (state(s) === null ? 0 : state(s) === "absent" ? 1 : state(s) === "in" ? 2 : 3), list = [...p.shifts].sort((a, b) => (over ? 0 : order(a) - order(b)) || a.from - b.from || named(a).localeCompare(named(b)));
  const text = (l: NightLine) => { const s = p.shifts.find((x) => x.id === l.shift); return [s && `${named(s)} ${WORD[l.kind]}${l.post ? ` ${postName(p, l.post)}` : ""}.`, l.text].filter(Boolean).join(" "); };
  return (
    <>
      <EventHead desk={desk} />
      {!desk.view.sentSame && <p className="note">This page follows roster {night.sent.number}. It was changed after that. <Link href={`/app/events/${first.id}/people`}>Send the new one</Link></p>}
      <div className="night">
        <section className="night-now" aria-labelledby="now">
          <h2 id="now">{over ? "This event is over" : now === null ? "One moment" : inTime ? `${here.length} here, ${[missing.length && `${missing.length} still missing`, away && `${away} did not come`].filter(Boolean).join(", ") || "nobody missing"}` : `Check-in opens at ${slotText(p.from - 24)}`}</h2>
          <div className="map-box"><Ground venue={d.venue} scene={scene} picture={pictureOf(d.venue)} label={describe(d, p, scene, slot)} /><p className="map-time">{slotText(slot)}</p></div>
          <Clock plan={p} slot={slot} set={setLook} now={now} />{look !== null && <button type="button" className="quiet" onClick={() => setLook(null)}>Back to now</button>}
        </section>
        <section className="night-log" aria-labelledby="log">
          <div className="row"><h2 id="log">Log</h2>{good.length > 0 && <Copy text={good.map((l) => `${timeOf(l.at, tz)} ${text(l)} (${l.by})`).join("\n")}>Copy the log</Copy>}</div>
          <Form className="note-form" button="Write it down" action={async (v, f) => { if (await put({ kind: "note", text: v.note })) f.reset(); }}><label className="field"><span>What happened</span><textarea name="note" rows={2} maxLength={1000} required /></label></Form>
          {lines.length ? <ol className="log">{[...lines].reverse().map((l) => <li key={l.id} data-kind={l.kind} className={l.struck ? "undone" : undefined}><time dateTime={l.at}>{timeOf(l.at, tz)}</time><span>{text(l)}<small> {l.by}{l.struck && `. Struck out by ${l.struck}`}</small></span>{!l.struck && <button type="button" className="quiet" disabled={busy} onClick={() => put({ kind: "strike", line: l.id })}>Strike out<span className="sr">: {text(l)}</span></button>}</li>)}</ol> : <p>Nothing yet. Every check-in and note lands here with a name and a time. A line can be struck out, but not deleted.</p>}
        </section>
        <section className="night-people" aria-labelledby="crew">
          <h2 id="crew">Crew</h2><p role="alert" className="error">{error}</p>
          <ul className="crew">{list.map((s) => { const st = state(s), m = last(s.id, "move"), at = m && st === "in" ? postName(p, m.post!) : st === "in" && stay(s) ? postName(p, stay(s)!.post) : shiftName(p, s), late = !st && now !== null && now >= s.from && now < s.to, phone = phones[d.roster[s.id]]; return (
            <li key={s.id} data-state={st ?? (late ? "late" : undefined)}>
              <div><strong>{named(s)}</strong>{s.role === "lead" && <span> (supervisor)</span>}<small>{span(s)}. {at}</small>{phone && (late || st === "absent") && <a href={`tel:${phone}`}>Call {phone}</a>}</div>
              <div className="crew-do">{st === "in" ? <><button type="button" className="secondary small" disabled={busy} onClick={() => setMove(s)}>Move<span className="sr"> {named(s)}</span></button><button type="button" className="secondary small" disabled={busy} onClick={() => put({ kind: "out", shift: s.id })}>Left<span className="sr">: {named(s)}</span></button></> : st === "out" ? <span>Went home {timeOf(last(s.id, "out")!.at, tz)}</span> : inTime ? <><button type="button" className="small" disabled={busy} onClick={() => put({ kind: "in", shift: s.id })}>Here<span className="sr">: {named(s)}</span></button>{!st && <button type="button" className="secondary small" disabled={busy} onClick={() => put({ kind: "absent", shift: s.id })}>No show<span className="sr">: {named(s)}</span></button>}{st && <span className="error">Did not come</span>}</> : <span>{st === "absent" ? "Did not come" : over ? "Not checked in" : clock(s.from)}</span>}</div>
            </li>); })}</ul>
        </section>
      </div>
      {move && <MoveSheet shift={move} name={named(move)} posts={p.posts.map((x) => [x.id, x.name])} close={() => setMove(null)} go={async (post, why) => { if (await put({ kind: "move", shift: move.id, post, text: why })) setMove(null); }} error={error} />}
      <p className="sr" role="status">{plural(here.length, "person", "people")} checked in</p>
    </>
  );
}
function MoveSheet({ shift, name, posts, close, go, error }: { shift: Shift; name: string; posts: string[][]; close: () => void; go: (post: string, why: string) => void; error: string }) {
  const [post, setPost] = useState(posts.find(([id]) => !shift.stays.some((y) => y.post === id))?.[0] ?? posts[0][0]), [why, setWhy] = useState("");
  return <Sheet title={`Move ${name}`} close={close}><form className="stack" onSubmit={(e) => { e.preventDefault(); go(post, why); }}><label className="field"><span>To this post</span><select value={post} onChange={(e) => setPost(e.target.value)}>{posts.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label><Text label="Why (you can leave this empty)" value={why} set={setWhy} max={300} /><p role="alert" className="error">{error}</p><button type="submit">Move and write it down</button></form></Sheet>;
}
