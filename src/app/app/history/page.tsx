import type { Metadata } from "next";
import { readCompany } from "@/product/company";
import { stamp } from "@/product/view";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "History" };

const WORDS: Record<string, string> = {
  "event.added": "Added an event", "event.copied": "Copied an event", "event.changed": "Changed an event", "event.undone": "Undid a change", "event.removed": "Removed an event", "plan.approved": "Approved", "roster.sent": "Sent",
  "guard.added": "Added a guard", "guard.changed": "Changed a guard", "guard.removed": "Removed a guard", "shift.accepted": "Said yes to", "shift.refused": "Said no to", "venue.saved": "Kept a venue", "venue.removed": "Removed a venue", "company.changed": "Changed rates or figures",
  "night.in": "Checked somebody in at", "night.out": "Checked somebody out at", "night.absent": "Marked a no show at", "night.move": "Moved somebody at", "night.note": "Wrote in the log of", "night.struck": "Struck out a line in the log of",
  "link.made": "Made a guard's link", "link.stopped": "Switched off a guard's link", "workspace.exported": "Downloaded everything",
};
const words = (a: string) => WORDS[a] ?? a[0].toUpperCase() + a.slice(1).replace(/[._]/g, " ");

export default async function Page() {
  const ws = await pageWorkspace(), { tz } = readCompany(ws);
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this workspace. The full record is in the export.</p>
      <ul className="history">{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><strong>{words(h.action)}{h.subject && !h.action.startsWith("link.") && ` ${h.subject}`}</strong><span>{h.user_name}, <time dateTime={h.at}>{stamp(h.at, tz)}</time></span></li>
      ))}</ul>
    </>
  );
}
