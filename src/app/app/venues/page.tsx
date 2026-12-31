import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Ground } from "@/client/ground";
import type { Venue } from "@/engine/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Venues" };
export default async function Page() {
  const ws = await pageWorkspace(), all = ws.data.list<{ id: string; name: string; venue: string }>("venue", { order: "name" }).map((v) => ({ ...v, venue: JSON.parse(v.venue) as Venue }));
  return (
    <>
      <h1>Venues</h1><p>Drawings you keep, so that the next event at the same place takes a minute.</p>
      {all.length ? <ul className="venues">{all.map((v) => <li key={v.id}><Ground venue={v.venue} label={`Drawing of ${v.name}`} picture={v.venue.picture ? `/api/files/${v.venue.picture}` : null} /><h2>{v.name}</h2><p>{v.venue.w} by {v.venue.h} feet, {((n) => `${n} ${n === 1 ? "gate" : "gates"}`)(v.venue.doors.filter((d) => d.kind === "gate").length)}</p><div className="buttons"><Link className="button small" href={`/app/events/new?venue=${v.id}`}>Plan an event here<span className="sr"> at {v.name}</span></Link><Do path={`/api/venues/${v.id}`} method="DELETE" confirm={`Remove ${v.name}? Events that use it keep their drawing.`}>Remove</Do></div></li>)}</ul>
        : <div className="empty"><h2>No venues yet</h2><p>Open the drawing of an event and choose Keep it in your venues.</p><Link className="button" href="/app">Go to your events</Link></div>}
    </>
  );
}
