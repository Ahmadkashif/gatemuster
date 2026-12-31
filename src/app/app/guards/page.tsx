import type { Metadata } from "next";
import { Guards } from "@/client/guards";
import { readCompany, readGuards } from "@/product/company";
import { addDays, clockAt } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
export const metadata: Metadata = { title: "Guards" };
export default async function Page() {
  const ws = await pageWorkspace(), guards = readGuards(ws), today = clockAt(readCompany(ws).tz).date;
  return <><h1>Guards</h1><Guards guards={guards} today={today} soon={addDays(today, 30)} links={Object.fromEntries(guards.map((g) => [g.id, getShare(ws, "guard", g.id)]))} /></>;
}
