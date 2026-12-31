import { z } from "zod";
import { approvePlan, changeEvent, readEvent, removeEvent, sendRoster, undoEvent } from "@/product/events";
import { Change } from "@/product/shapes";
import { api } from "@/server/api";

const reason = z.string().trim().max(500).default("");
const Ask = z.object({ base: z.number().int().min(1) }).and(z.discriminatedUnion("ask", [
  z.object({ ask: z.literal("change"), change: Change }), z.object({ ask: z.literal("undo") }),
  z.object({ ask: z.literal("approve"), reason }), z.object({ ask: z.literal("send"), reason, email: z.boolean().default(false) }),
]));
export const GET = api(({ ws, params }) => ({ view: readEvent(ws, params.id) }));
export const POST = api(async ({ ws, params, body }) => {
  readEvent(ws, params.id);
  const a = await body(Ask);
  switch (a.ask) {
    case "change": return { view: changeEvent(ws, params.id, a.base, a.change) };
    case "undo": return { view: undoEvent(ws, params.id, a.base) };
    case "approve": return { view: approvePlan(ws, params.id, a.base, a.reason) };
    case "send": return { view: await sendRoster(ws, params.id, a.base, a.reason, a.email) };
  }
});
export const DELETE = api(({ ws, params }) => removeEvent(ws, params.id));
