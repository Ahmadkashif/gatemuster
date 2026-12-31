import { readCompany, saveCompany } from "@/product/company";
import { CompanyShape } from "@/product/shapes";
import { api } from "@/server/api";
export const GET = api(({ ws }) => ({ company: readCompany(ws) }));
export const PUT = api(async ({ ws, body }) => { saveCompany(ws, await body(CompanyShape)); return { company: readCompany(ws) }; });
