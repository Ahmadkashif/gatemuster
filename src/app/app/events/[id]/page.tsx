import type { Metadata } from "next";
import { PlanDesk } from "@/client/plan-desk";
import { pageEvent } from "@/product/page";
export const metadata: Metadata = { title: "Plan" };
export default async function Page({ params }: PageProps<"/app/events/[id]">) { const { view } = await pageEvent(params); return <PlanDesk first={view} />; }
