import { notFound } from "next/navigation";
import { Oops } from "../server/errors.ts";
import { pageWorkspace } from "../server/page.ts";
import { readEvent } from "./events.ts";
/** The event of a page, or the "does not exist" page. */
export async function pageEvent(params: Promise<{ id: string }>) {
  const ws = await pageWorkspace(), { id } = await params;
  try { return { ws, view: readEvent(ws, id) }; } catch (e) { if (e instanceof Oops) notFound(); throw e; }
}
