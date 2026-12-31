import type { Metadata } from "next";
import { NewEvent } from "@/client/new-event";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Plan an event" };
export default async function Page({ searchParams }: PageProps<"/app/events/new">) {
  const ws = await pageWorkspace(), { venue } = await searchParams;
  return <><h1>Plan an event</h1><NewEvent venue={typeof venue === "string" ? venue : undefined} venues={ws.data.list<{ id: string; name: string; venue: string }>("venue", { order: "name" }).map((v) => ({ id: v.id, name: v.name, venue: JSON.parse(v.venue) }))} /></>;
}
