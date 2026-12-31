import type { Metadata } from "next";
import { CompanyForm } from "@/client/company-form";
import { readCompany } from "@/product/company";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Rates and figures" };
const US = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "America/Puerto_Rico"];
export default async function Page() { const { made: _, ...c } = readCompany(await pageWorkspace()); return <><h1>Rates and figures</h1><CompanyForm company={c} zones={[...new Set([...US, c.tz])]} /></>; }
