import type { Metadata } from "next";
import { NightDesk } from "@/client/night-desk";
import { readCompany, readGuards } from "@/product/company";
import { nightOf } from "@/product/events";
import { pageEvent } from "@/product/page";
export const metadata: Metadata = { title: "On the day" };
export default async function Page({ params }: PageProps<"/app/events/[id]/night">) {
  const { ws, view } = await pageEvent(params);
  return <NightDesk first={view} night={nightOf(ws, view.id)} tz={readCompany(ws).tz} phones={Object.fromEntries(readGuards(ws).filter((g) => g.phone).map((g) => [g.id, g.phone]))} />;
}
