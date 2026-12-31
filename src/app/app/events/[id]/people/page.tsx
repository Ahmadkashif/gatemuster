import type { Metadata } from "next";
import { PeopleDesk } from "@/client/people-desk";
import { readCompany, readGuards } from "@/product/company";
import { busyAround } from "@/product/events";
import { pageEvent } from "@/product/page";
export const metadata: Metadata = { title: "People" };
export default async function Page({ params }: PageProps<"/app/events/[id]/people">) {
  const { ws, view } = await pageEvent(params);
  return <PeopleDesk first={view} guards={readGuards(ws)} busy={busyAround(ws, view.id, view.doc.date)} tz={readCompany(ws).tz} company={ws.name} sample={!!ws.sample} />;
}
