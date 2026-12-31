import { z } from "zod";
import { answerFor } from "@/product/events";
import { visitor } from "@/server/api";
import { scoped } from "@/server/scoped";

/** A guard says if they can work one event. Nothing else can be changed by link. */
export const POST = visitor<{ id: string; name: string; answers: string }>("guard", async ({ visit, body }) => {
  const { event, ok } = await body(z.object({ event: z.uuid(), ok: z.boolean() })), { name, ...answer } = answerFor({ data: scoped(visit.workspaceId) }, event, visit.row.id, ok);
  visit.update({ answers: JSON.stringify({ ...JSON.parse(visit.row.answers), [event]: answer }) });
  visit.record(visit.row.name, ok ? "shift.accepted" : "shift.refused", name);
});
