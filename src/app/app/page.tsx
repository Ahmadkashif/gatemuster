import type { Metadata } from "next";
import Link from "next/link";
import { EventTools } from "@/client/event-tools";
import { readCompany, readGuards } from "@/product/company";
import { type EventLine, listEvents } from "@/product/events";
import { askOwner, canDelete } from "@/product/finished";
import { clockAt, dateShort, hours, plural } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Events" };
/** The next thing somebody has to do for this event. */
function next(e: EventLine): [string, string, "todo" | "ok" | "bad"] {
  if (e.status === "lost") return ["Lost", "", "ok"];
  if (e.bad && !e.same) return [`${plural(e.bad, "point")} to decide`, "", "bad"];
  if (!e.same) return [e.approved ? "Changed, approve again" : "Approve the plan", "", "todo"];
  if (e.status === "bid") return ["Bid is ready", "/bid", "ok"];
  if (e.open) return [`${plural(e.open, "open shift")}`, "/people", "todo"];
  if (!e.sent) return ["Send the roster", "/people", "todo"];
  return ["Roster is out", "/night", "ok"];
}
export default async function Page() {
  const ws = await pageWorkspace(), events = listEvents(ws), today = clockAt(readCompany(ws).tz).date, guards = readGuards(ws).length;
  if (!events.length) return (
    <section className="empty"><h1>Plan your first event</h1>
      <p>Take an event you know well. Then you see at once if the numbers fit what you would do.</p>
      <ol className="steps"><li>Choose a shape for the site and type the crowd and the times</li><li>Move the gates to where they are, and look at each post</li><li>Put in your rates and open the proposal</li><li>Add your guards, suggest a roster and send it</li></ol>
      <p className="buttons"><Link className="button big" href="/app/events/new">Plan an event</Link>{!guards && <Link href="/app/guards">Add guards first</Link>}</p></section>
  );
  const now = events.filter((e) => e.date === today && e.status !== "lost"), coming = events.filter((e) => e.date > today && e.status !== "lost"), past = events.filter((e) => e.date < today || e.status === "lost").reverse();
  const row = (e: EventLine) => { const [what, to, tone] = e.date < today ? ["Log", "/night", "ok"] : e.date === today && e.sent ? ["Check people in", "/night", "todo"] : next(e); return (
    <li key={e.id} className="event"><time dateTime={e.date}><b>{Number(e.date.slice(8))}</b>{dateShort(e.date).replace(/ \d+$/, "").replace(",", "")}</time>
      <div className="event-name"><Link href={`/app/events/${e.id}`}>{e.name}</Link><small>{e.crowd.toLocaleString("en-US")} people{e.client && `, for ${e.client}`}</small></div>
      <div className="event-size"><b>{e.peak}</b> on duty<small>{hours(e.paid)} paid hours</small></div>
      <Link className={`next next-${tone}`} href={`/app/events/${e.id}${to}`}>{what}<span className="sr"> for {e.name}</span></Link><EventTools id={e.id} name={e.name} ask={canDelete(ws, e) ? null : `This event had an approved plan. ${askOwner(ws, "remove it")}`} /></li>); };
  return (
    <>
      <div className="row"><h1>Events</h1><Link className="button" href="/app/events/new">Plan an event</Link></div>
      {now.length > 0 && <section className="today" aria-labelledby="today"><h2 id="today">Today</h2><ul className="events">{now.map(row)}</ul></section>}
      {coming.length > 0 && <section aria-labelledby="coming"><h2 id="coming">Coming up</h2><ul className="events">{coming.map(row)}</ul></section>}
      {past.length > 0 && <section aria-labelledby="past"><h2 id="past">Past and lost</h2><ul className="events">{past.map(row)}</ul></section>}
    </>
  );
}
