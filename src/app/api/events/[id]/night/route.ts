import { addNight, nightOf, readEvent } from "@/product/events";
import { NightShape } from "@/product/shapes";
import { api } from "@/server/api";

export const GET = api(({ ws, params }) => { readEvent(ws, params.id); return { lines: nightOf(ws, params.id)?.lines ?? [] }; });
export const POST = api(async ({ ws, params, body }) => { readEvent(ws, params.id); return { lines: addNight(ws, params.id, await body(NightShape)).lines }; });
