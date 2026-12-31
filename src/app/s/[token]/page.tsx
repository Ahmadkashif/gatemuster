import type { Metadata } from "next";
import { Answer } from "@/client/answer";
import { Ground } from "@/client/ground";
import { clock } from "@/engine";
import { guardShifts } from "@/product/events";
import { dateText, span } from "@/product/view";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";
import "./mine.css";

export const metadata: Metadata = { title: "Your shifts", robots: "noindex" };

export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const { row, workspaceName, workspaceId } = await pageShare<{ id: string; name: string; answers: string }>("guard", token);
  const all = guardShifts({ data: scoped(workspaceId) }, row.id, JSON.parse(row.answers)), events = [...new Set(all.map((s) => s.event))];
  return (
    <main className="mine">
      <header><p>{workspaceName}</p><h1>{row.name}</h1></header>
      {!all.length && <p className="note">You have no shifts coming up. This page shows one as soon as it is sent, so keep the link.</p>}
      {events.map((id) => { const mine = all.filter((s) => s.event === id), e = mine[0], posts = [...new Map(mine.flatMap((s) => s.stays).filter((y) => y.post !== "break" && y.post !== "relief").map((y) => [y.post, y])).values()], main = [...posts].sort((a, b) => b.to - b.from - (a.to - a.from))[0]; const at = main?.post.split(":")[1]; const known = [...e.venue.areas, ...e.venue.doors].some((x) => x.id === at) ? at : null; return (
        <section key={id} aria-labelledby={id}>
          <p className="mine-date">{dateText(e.date)}</p><h2 id={id}>{mine.map((s) => span(s)).join(" and ")}</h2><p>{e.name}{e.site && <><br />{e.site}</>}</p>
          <Answer token={token} event={id} first={e.answer} />
          {known && <figure><Ground venue={e.venue} mine={known} label={`Drawing of ${e.venue.name}. Your main post is ${main.name}.`} /><figcaption>Your main post: {main.name}</figcaption></figure>}
          <ol className="stays">{mine.flatMap((s) => s.stays.map((y) => <li key={s.from + y.from} data-at={y.post === "break" ? "break" : undefined}><time>{clock(y.from)}</time><div><strong>{y.name}</strong>{y.order && <p>{y.order}</p>}</div></li>))}</ol>
        </section>); })}
      <p className="hint">Something wrong? Call your manager. Only they can change the roster.</p>
    </main>
  );
}
