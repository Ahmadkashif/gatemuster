import type { Metadata } from "next";
import { BidDesk } from "@/client/bid-desk";
import { pageEvent } from "@/product/page";
export const metadata: Metadata = { title: "Bid" };
export default async function Page({ params }: PageProps<"/app/events/[id]/bid">) { return <BidDesk first={(await pageEvent(params)).view} />; }
