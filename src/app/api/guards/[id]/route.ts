import { changeGuard } from "@/product/company";
import { removeGuard } from "@/product/events";
import { GuardShape } from "@/product/shapes";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => { ws.data.get("guard", params.id, "That guard"); return { guard: changeGuard(ws, params.id, await body(GuardShape)) }; });
export const DELETE = api(({ ws, params }) => removeGuard(ws, params.id));
