import type { Metadata } from "next";
import { VenueDesk } from "@/client/venue-desk";
import { pageEvent } from "@/product/page";
export const metadata: Metadata = { title: "Drawing" };
export default async function Page({ params }: PageProps<"/app/events/[id]/venue">) { return <VenueDesk first={(await pageEvent(params)).view} />; }
