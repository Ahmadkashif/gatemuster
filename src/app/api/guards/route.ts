import { z } from "zod";
import { addGuards, readGuards } from "@/product/company";
import { GuardShape } from "@/product/shapes";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ guards: readGuards(ws) }));
export const POST = api(async ({ ws, body }) => ({ guards: addGuards(ws, (await body(z.object({ guards: z.array(GuardShape).min(1, "Add at least one person").max(150) }))).guards) }));
