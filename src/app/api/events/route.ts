import { z } from "zod";
import { addEvent, copyEvent, listEvents } from "@/product/events";
import { DateText, NewEvent } from "@/product/shapes";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ events: listEvents(ws) }));
export const POST = api(async ({ ws, body }) => {
  const a = await body(z.union([z.object({ copy: z.uuid(), date: DateText }), NewEvent]));
  return { view: "copy" in a ? copyEvent(ws, a.copy, a.date) : addEvent(ws, a) };
});
