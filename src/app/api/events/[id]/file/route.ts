import { z } from "zod";
import { readCompany } from "@/product/company";
import { type ApprovalRow, planFor, readEvent } from "@/product/events";
import { readGuards } from "@/product/company";
import type { Frozen } from "@/product/shapes";
import { bidCsv, crewPdf, type Paper, postsCsv, proposalPdf, rosterCsv } from "@/product/sheet";
import { api, download } from "@/server/api";
import { notFound } from "@/server/errors";
import { dayOf } from "@/server/zone";

const Ask = z.object({ as: z.enum(["proposal", "posts", "bid", "crew", "roster"]), approval: z.string().max(64).optional() });
/** An event as a file: as it is on screen, or as it was when it was approved. */
export const GET = api(async ({ ws, req, params }) => {
  const v = readEvent(ws, params.id), { as, approval } = Ask.parse(Object.fromEntries(new URL(req.url).searchParams)), { phone } = readCompany(ws);
  let x: Paper;
  if (approval) {
    const a = ws.data.get<ApprovalRow>("approval", approval, "That approval"); if (a.event_id !== v.id) throw notFound("That approval");
    x = { company: ws.name, phone, ...(JSON.parse(a.state) as Frozen), approved: { number: a.number, by: a.by_name, on: dayOf(ws, a.created_at) } };
  } else x = { company: ws.name, phone, doc: v.doc, plan: planFor(v.doc), approved: v.same && v.approved ? { ...v.approved, on: dayOf(ws, v.approved.at) } : null, people: Object.fromEntries(readGuards(ws).map((g) => [g.id, g.name])) };
  const name = `${x.doc.date} ${x.doc.name}`.replace(/[^\w -]/g, "").replace(/\s+/g, "-").toLowerCase(), sheet = "text/csv; charset=utf-8";
  switch (as) {
    case "proposal": return download(await proposalPdf(x), `${name}-proposal.pdf`, "application/pdf", { inline: true });
    case "crew": return download(await crewPdf(x), `${name}-crew.pdf`, "application/pdf", { inline: true });
    case "posts": return download(postsCsv(x), `${name}-posts.csv`, sheet);
    case "roster": return download(rosterCsv(x), `${name}-roster.csv`, sheet);
    case "bid": return download(bidCsv(x), `${name}-bid-internal.csv`, sheet);
  }
});
