// Takes the pictures on the website, in docs/screenshots and for sharing, from a running server with a fresh DATA_DIR.
// Usage: npm run build && npm start, then: node scripts/pictures.ts (needs pdftoppm). Take them between 8 AM and 6 PM New York time, when the sample has an event that is on.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

const base = process.env.APP_URL ?? "http://127.0.0.1:5232";
mkdirSync("public/shots", { recursive: true });
mkdirSync("docs/screenshots", { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
const phone = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
const laptop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
const shot = async (page: Page, name: string, site: string | null, full = false) => {
  if (full) await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  await page.waitForTimeout(500);
  const png = await page.screenshot({ fullPage: full, path: `docs/screenshots/${name}.png` });
  if (site) await sharp(png).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`public/shots/${site}.webp`);
};
const sample = async (page: Page) => { await page.goto(base); await page.getByRole("button", { name: "Open the sample company" }).first().click(); await page.waitForURL("**/app"); };
const go = async (page: Page, event: string, tab = "") => { await page.goto(`${base}/app`); const to = await page.getByRole("link", { name: event, exact: true }).getAttribute("href"); await page.goto(`${base}${to}${tab}`); return `${base}${to}`; };

const l = await laptop.newPage();
await l.goto(base); await shot(l, "home-first-laptop", null); await shot(l, "home-laptop", null, true);
await sample(l); await shot(l, "events-laptop", null, true);
await go(l, "County relay finals"); await shot(l, "plan-laptop", "plan"); await shot(l, "plan-full-laptop", null, true);
await l.getByRole("button", { name: /North gate/ }).click(); await shot(l, "post-laptop", null);
await go(l, "Founders Day parade and street fair", "/venue"); await l.getByRole("button", { name: "East block", exact: true }).click(); await shot(l, "venue-laptop", "venue"); await shot(l, "venue-full-laptop", null, true);
const fair = await go(l, "Founders Day parade and street fair", "/bid"); await shot(l, "bid-laptop", "bid"); await shot(l, "bid-full-laptop", null, true);
await go(l, "County relay finals", "/people"); await shot(l, "people-laptop", "people"); await shot(l, "people-full-laptop", null, true);
await go(l, "Elm Street winter fair", "/night"); await l.waitForTimeout(500); await shot(l, "night-laptop", "night"); await shot(l, "night-full-laptop", null, true);
await go(l, "Westfield High graduation", "/night"); await shot(l, "night-past-laptop", null, true);
await go(l, "State cross-country meet"); await shot(l, "plan-too-small-laptop", null, true);
const relay = await go(l, "County relay finals");
for (const as of ["proposal", "crew"]) {
  writeFileSync(`docs/screenshots/${as}.pdf`, await (await l.request.get(`${as === "crew" ? relay : fair.replace("/bid", "")}/file?as=${as}`.replace("/app/events/", "/api/events/"))).body());
  execFileSync("pdftoppm", ["-r", "110", "-png", `docs/screenshots/${as}.pdf`, `docs/screenshots/${as}`]);
}
await sharp((await import("node:fs")).readdirSync("docs/screenshots").filter((f) => /^proposal-0*1\.png$/.test(f)).map((f) => `docs/screenshots/${f}`)[0]).resize({ width: 800 }).webp({ quality: 84 }).toFile("public/shots/proposal.webp");
for (const f of (await import("node:fs")).readdirSync("docs/screenshots")) if (/^(proposal|crew)-0*[3-9]\.png$/.test(f)) rmSync(`docs/screenshots/${f}`);
await l.goto(`${base}/app/guards`); await shot(l, "guards-laptop", null, true);
await go(l, "County relay finals", "/people");
const name = await l.locator(".shift select").first().evaluate((s: HTMLSelectElement) => s.selectedOptions[0].text.split(",")[0]);
await l.goto(`${base}/app/guards`); await l.getByRole("button", { name: new RegExp(`^${name}`) }).click(); await l.getByRole("button", { name: "Make a link" }).click(); await shot(l, "guard-link-laptop", null);
const link = await l.locator("[data-part=share] code").innerText();
const p = await phone.newPage(); await p.setViewportSize({ width: 390, height: 760 }); await p.goto(link); await shot(p, "guard-phone", "guard"); await shot(p, "guard-full-phone", null, true); await p.setViewportSize({ width: 360, height: 740 });
for (const [path, name] of [["app/venues", "venues"], ["app/company", "company"], ["app/history", "history"], ["app/events/new", "new"], ["app/settings", "settings"], ["pricing", "pricing"], ["how-it-works", "how"], ["method", "method"], ["help", "help"], ["privacy", "privacy"], ["sign-up", "sign-up"]]) { await l.goto(`${base}/${path}`); await shot(l, `${name}-laptop`, null, true); }

await p.goto(base); await shot(p, "home-first-phone", null); await shot(p, "home-phone", null, true);
await sample(p); await shot(p, "events-phone", null, true);
for (const [event, tab, name] of [["County relay finals", "", "plan"], ["Founders Day parade and street fair", "/bid", "bid"], ["Founders Day parade and street fair", "/venue", "venue"], ["County relay finals", "/people", "people"], ["Elm Street winter fair", "/night", "night"]]) { await go(p, event, tab); await p.waitForTimeout(300); await shot(p, `${name}-phone`, null, true); }
for (const path of ["how-it-works", "pricing", "method"]) { await p.goto(`${base}/${path}`); await shot(p, `${path}-phone`, null, true); }
const share = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage();
await share.goto(base); await share.waitForTimeout(500); await share.screenshot({ path: "public/share.png" });
await browser.close();
