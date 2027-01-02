import { readFileSync } from "node:fs";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import { bid, clock, forClient, type Plan, ruleFor, SEARCH } from "../engine/index.ts";
import { Oops } from "../server/errors.ts";
import { csv } from "../server/export.ts";
import { dateText, type Doc, hours, money, postName, shiftName, span } from "./view.ts";

export type Paper = { company: string; phone: string; doc: Doc; plan: Plan; /** `on` is the day where the company is. */ approved: { number: number; by: string; on: string } | null; people: Record<string, string> };
const font = (name: string) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "src/product/fonts", `GatemusterSheet-${name}.ttf`));
const BOM = "\ufeff"; // makes Excel read accents correctly
const ROLE = { guard: "Guard", lead: "Supervisor" } as const;
/** "2 from 5:00 PM to 6:30 PM; 4 from ..." without the empty times. */
export function needLines(p: Plan, need: number[]): { from: number; to: number; count: number }[] {
  const out: { from: number; to: number; count: number }[] = [];
  need.forEach((count, k) => { const last = out.at(-1); if (last && last.count === count && last.to === p.from + k) last.to++; else out.push({ from: p.from + k, to: p.from + k + 1, count }); });
  return out.filter((x) => x.count);
}
/** For the client: every step when there are few, else the start, the highest number and the end. The spreadsheet has every step. */
export function needText(p: Plan, need: number[]): string {
  const all = needLines(p, need), one = (n: { from: number; to: number; count: number }) => `${n.count}: ${span(n)}`;
  if (all.length < 5) return all.map(one).join("\n");
  const top = Math.max(...all.map((n) => n.count)), high = all.filter((n) => n.count === top), first = all[0], end = all.at(-1)!;
  return [first.count < top && `${first.count} from ${clock(first.from)}`, `Up to ${top} between ${clock(high[0].from)} and ${clock(high.at(-1)!.to)}`, end.count < top && `${end.count} until ${clock(end.to)}`].filter(Boolean).join("\n");
}
/** The posts as the client reads them. "You" is the company, so its name stands there. A post that the company took out has no hours and no row, like one that was never planned. A rule keeps its row. */
export function clientRows({ plan, company }: Pick<Paper, "plan" | "company">): string[][] {
  const who = company.replace(/\.$/, "");
  return plan.posts.filter((p) => p.need.some(Boolean) || p.why.some((w) => w.kind === "rule")).map((p) => [p.name, needText(plan, p.need) || "Nobody",
    p.why.map((w) => (w.kind === "rule" ? `Rule. ${w.text}` : w.kind === "yours" ? w.text.replace(/ by you\.$/, () => ` by ${who}.`) : w.text)).join("\n")]);
}
export const postsCsv = ({ doc, plan }: Paper) => BOM + csv(["Event", "Date", "Post", "Role", "People", "From", "To", "Reason", "Kind of reason", "Orders"], plan.posts.flatMap((x) => needLines(plan, x.need).map((n) => ({
  Event: doc.name, Date: doc.date, Post: x.name, Role: ROLE[x.role], People: n.count, From: clock(n.from), To: clock(n.to), Reason: x.why.map((w) => w.text).join(" "), "Kind of reason": [...new Set(x.why.map((w) => ({ rule: "Rule", figure: "Planning figure", yours: "Your change" })[w.kind]))].join(", "), Orders: doc.orders[x.id] ?? "" }))));
export const rosterCsv = ({ doc, plan, people }: Paper) => BOM + csv(["Event", "Date", "Shift", "Role", "Name", "From", "To", "Paid hours", "Posts"], plan.shifts.map((s, i) => ({
  Event: doc.name, Date: doc.date, Shift: i + 1, Role: ROLE[s.role], Name: people[doc.roster[s.id]] ?? "Open", From: clock(s.from), To: clock(s.to), "Paid hours": hours(s.to - s.from), Posts: s.stays.map((y) => `${clock(y.from)} ${postName(plan, y.post)}`).join("; ") })));
/** For the company only: it has pay, cost and margin. */
export function bidCsv({ doc, plan }: Paper): string {
  if (!doc.rates) throw new Oops(409, "Enter your rates first.");
  const b = bid(plan, doc.rates), r = doc.rates, amount = (c: number) => (c / 100).toFixed(2);
  return BOM + csv(["Line", "Shifts", "Paid hours", "Bill rate", "Price", "Pay rate", "Cost"], [
    ...b.lines.map((l) => ({ Line: ROLE[l.role], Shifts: l.people, "Paid hours": l.hours, "Bill rate": amount(l.rate), Price: amount(l.cents), "Pay rate": amount(r.pay[l.role]), Cost: amount(Math.round(l.hours * r.pay[l.role] * (1 + r.onTop / 100))) })),
    ...b.extras.map((x) => ({ Line: x.name, Price: amount(x.cents), Cost: amount(x.cents) })), { Line: "Total", Price: amount(b.price), Cost: amount(b.cost) }]);
}

const INK = "#2A1B3D", MAIN = "#5B2A86", PALE = "#ECE7F2", LINE = "#C9BFD6", VEST = "#E6F23A";
type PDF = InstanceType<typeof PDFDocument>;
async function make(title: string, body: (d: PDF) => void, all: string, layout: "portrait" | "landscape" = "portrait"): Promise<Uint8Array<ArrayBuffer>> {
  const d = new PDFDocument({ size: "LETTER", layout, margins: { top: 48, left: 48, right: 48, bottom: 48 }, bufferPages: true, info: { Title: title, Creator: "Gatemuster" }, lang: "en" });
  const parts: Buffer[] = [], done = new Promise<void>((ok, no) => { d.on("data", (b: Buffer) => parts.push(b)); d.on("end", () => ok()); d.on("error", no); });
  d.registerFont("r", font("Regular")).registerFont("b", font("Bold")).font("r").fillColor(INK);
  const f = (d as unknown as { _font: { font: { hasGlyphForCodePoint(c: number): boolean } } })._font.font;
  const odd = [...new Set(all)].filter((c) => c > " " && !f.hasGlyphForCodePoint(c.codePointAt(0)!));
  if (odd.length) throw new Oops(422, `The PDF can't show these characters: ${odd.slice(0, 8).join(" ")}. Change them, or print the page from your browser.`);
  body(d);
  const pages = d.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) { d.switchToPage(i); d.page.margins.bottom = 0; d.font("r").fontSize(8).fillColor(INK).text(`${title}. Page ${i + 1} of ${pages.count}`, 48, d.page.height - 30, { width: d.page.width - 96, lineBreak: false }); }
  d.end(); await done;
  return new Uint8Array(Buffer.concat(parts));
}
const wide = (d: PDF) => d.page.width - 96;
const room = (d: PDF, h: number) => { if (d.y + h > d.page.height - 52) d.addPage(); };
/** The site from above: areas, gates and exits, with the most people at each post. */
function map(d: PDF, { doc, plan }: Paper, height: number) {
  const v = doc.venue, k = Math.min(wide(d) / v.w, height / v.h), x0 = 48 + (wide(d) - v.w * k) / 2, y0 = d.y;
  const most = (at: string) => { const all = plan.posts.filter((p) => p.at === at); return Math.max(0, ...plan.onDuty.map((_, k) => all.reduce((n, p) => n + (p.need[k] ?? 0), 0))); };
  d.rect(x0, y0, v.w * k, v.h * k).fill(PALE);
  const tag = (t: string, x: number, y: number, w: number, h = 99) => { let s = 8.5; d.font("b").fontSize(s); while (s > 5 && (Math.max(...t.split(" ").map((x) => d.widthOfString(x))) > w || d.heightOfString(t, { width: w + 2 }) > h)) d.fontSize((s -= 0.5)); d.fillColor(INK).text(t, x, y, w < 200 ? { width: w + 2 } : { lineBreak: false }); };
  for (const a of v.areas) { d.rect(x0 + a.x * k, y0 + a.y * k, a.w * k, a.h * k).lineWidth(0.8).fillAndStroke("#fff", LINE); const n = most(a.id); if (a.h * k > 11) tag(`${a.name}${n ? `, ${n}` : ""}`, x0 + a.x * k + 4, y0 + a.y * k + 3, a.w * k - 6, a.h * k - 3); }
  for (const g of v.doors) { const x = x0 + g.x * k, y = y0 + g.y * k, n = most(g.id); d.circle(x, y, 8).lineWidth(1.2).fillAndStroke(g.kind === "gate" ? VEST : "#fff", INK); d.font("b").fontSize(8); d.fillColor(INK).text(String(n), x - 8, y - 4, { width: 16, align: "center", lineBreak: false }); d.fontSize(8); const w = d.widthOfString(g.name); tag(g.name, Math.max(x0 + 2, Math.min(x0 + v.w * k - w - 2, x - w / 2)), y + 20 > y0 + v.h * k ? y - 20 : y + 10, 200); }
  d.y = y0 + v.h * k + 6; d.x = 48;
  d.font("r").fontSize(8.5).fillColor(INK).text("Numbers show the most people at each post. Yellow circles are gates, white circles are exits.", 48, d.y, { width: wide(d) });
}
type Col = { w: number; t: string; right?: boolean };
function table(d: PDF, cols: Col[], rows: string[][], size = 9.5) {
  const all = wide(d), sum = cols.reduce((n, c) => n + c.w, 0), ws = cols.map((c) => (c.w / sum) * all), pad = 5;
  const line = (cells: string[], face: "r" | "b", fill?: string) => {
    d.font(face).fontSize(size); const h = Math.max(...cells.map((c, i) => d.heightOfString(c || " ", { width: ws[i] - pad * 2 }))) + 8;
    if (d.y + h > d.page.height - 52) { d.addPage(); if (!fill) line(cols.map((c) => c.t), "b", PALE); d.font(face).fontSize(size); }
    const y = d.y; let x = 48; if (fill) d.rect(48, y, all, h).fill(fill); d.fillColor(INK);
    cells.forEach((c, i) => { d.text(c, x + pad, y + 5, { width: ws[i] - pad * 2, align: cols[i].right ? "right" : "left" }); x += ws[i]; });
    d.moveTo(48, y + h).lineTo(48 + all, y + h).lineWidth(0.5).stroke(LINE); d.y = y + h; d.x = 48;
  };
  line(cols.map((c) => c.t), "b", PALE); for (const r of rows) line(r, "r");
}
const head = (d: PDF, t: string) => { room(d, 90); d.moveDown(1.1); d.font("b").fontSize(14).fillColor(MAIN).text(t, 48, d.y); d.moveDown(0.35); d.font("r").fontSize(10.5).fillColor(INK); };
const text = (x: Paper) => JSON.stringify([x.company, x.phone, x.doc.name, x.doc.client, x.doc.site, x.doc.venue.areas.map((a) => a.name), x.doc.venue.doors.map((a) => a.name), x.doc.rates?.extras, x.doc.orders, x.people, x.plan.posts.map((p) => p.name)]).replace(/\\[nrt]/g, " ");
const facts = ({ doc }: Paper) => { const e = doc.facts; return `${e.crowd.toLocaleString("en-US")} people expected. Doors ${clock(e.doors)}${e.shape === "day" ? "" : `, start ${clock(e.start)}`}, end ${clock(e.end)}. At the gates: ${SEARCH[e.search].toLowerCase()}.${e.alcohol ? ` Alcohol until ${clock(e.barEnd)}.` : " No alcohol."}`; };

/** For the client: posts, hours, reasons and price. Pay, cost and margin are never passed in here. */
export function proposalPdf(x: Paper): Promise<Uint8Array<ArrayBuffer>> {
  const { doc, plan, company, phone } = x;
  if (!doc.rates) throw new Oops(409, "Enter your rates first. The proposal needs a price.");
  const b = forClient(bid(plan, doc.rates)), rule = ruleFor(doc.facts, doc.venue), shifts = plan.shifts.length;
  return make(`${company}: security proposal for ${doc.name}`, (d) => {
    d.rect(0, 0, d.page.width, 14).fill(VEST);
    d.font("b").fontSize(11).fillColor(INK).text(company, 48, 44); if (phone) d.font("r").fontSize(10).text(phone);
    d.moveDown(0.8).font("b").fontSize(23).fillColor(MAIN).text(doc.name, { width: wide(d) });
    d.font("r").fontSize(11).fillColor(INK).text(`Security staffing proposal${doc.client ? ` for ${doc.client}` : ""}. ${dateText(doc.date)}${doc.site ? `, ${doc.site}` : ""}.`).moveDown(0.4).text(facts(x));
    if (!x.approved) d.moveDown(0.4).font("b").text("Draft. Nobody has approved this plan yet.");
    d.moveDown(0.7).font("b").fontSize(13).text(`${shifts} people, ${hours(plan.paid)} hours, ${money(b.price)}`).moveDown(0.5);
    map(d, x, 220);
    head(d, "Price");
    table(d, [{ w: 4, t: "" }, { w: 1.4, t: "People", right: true }, { w: 1.4, t: "Hours", right: true }, { w: 1.6, t: "Rate", right: true }, { w: 2, t: "Amount", right: true }], [
      ...b.lines.map((l) => [l.role === "lead" ? "Supervisors" : "Guards", String(l.people), l.hours.toLocaleString("en-US"), money(l.rate), money(l.cents)]), ...b.extras.map((e) => [e.name, "", "", "", money(e.cents)]), ["Total", "", "", "", money(b.price)]], 10.5);
    head(d, "Every post, with its hours and its reason");
    table(d, [{ w: 2.2, t: "Post" }, { w: 2.6, t: "People and hours" }, { w: 4.6, t: "Why" }], clientRows(x), 9);
    head(d, "Rules and planning figures");
    if (rule) { d.text(`${rule.place.name}. Source: ${rule.place.body}, ${rule.place.source}, read on ${rule.place.read}: ${rule.place.url}`).moveDown(0.3); for (const s of rule.place.says) d.text(s).moveDown(0.2);
      if (rule.trained) d.text(`For this event the rule asks for ${rule.trained} trained crowd managers on duty from the doors to the end.`); if (rule.guards) d.text(`For this event the rule asks for at least ${rule.guards} guards.`); if (!rule.trained && !rule.guards) d.text("For this event the text above asks for no set number."); d.moveDown(0.3).text(rule.place.ask); }
    else d.text("We have not looked up the rules of this place. Please confirm with the fire official what they ask for.");
    d.moveDown(0.4).text("Reasons that are not marked as a rule are planning figures. The fire or police official may ask for more. This is a staffing plan for the numbers above. If the crowd, the times or the site change, the plan has to change too.");
    if (x.approved) d.moveDown(0.6).font("b").text(`Plan ${x.approved.number}, approved by ${x.approved.by} on ${dateText(x.approved.on)}.`);
  }, text(x));
}
/** For the supervisor's clipboard: the site, who stands where and when, and the orders. */
export function crewPdf(x: Paper): Promise<Uint8Array<ArrayBuffer>> {
  const { doc, plan, people } = x;
  return make(`${doc.name}: crew sheet`, (d) => {
    d.font("b").fontSize(20).fillColor(MAIN).text(doc.name, 48, 44); d.font("r").fontSize(10.5).fillColor(INK).text(`${dateText(doc.date)}${doc.site ? `, ${doc.site}` : ""}. ${facts(x)}`, { width: wide(d) }).moveDown(0.6);
    map(d, x, 250); head(d, "Who works where");
    table(d, [{ w: 0.7, t: "Here" }, { w: 2.2, t: "Name" }, { w: 1.2, t: "Role" }, { w: 2, t: "Shift" }, { w: 5, t: "Posts" }], [...plan.shifts].sort((a, b) => a.from - b.from || shiftName(plan, a).localeCompare(shiftName(plan, b))).map((s) => ["", people[doc.roster[s.id]] ?? "Open", ROLE[s.role], span(s), s.stays.map((y) => `${clock(y.from)} ${postName(plan, y.post)}`).join(", ")]));
    const orders = plan.posts.filter((p) => doc.orders[p.id]);
    if (orders.length) { head(d, "Orders"); for (const p of orders) { room(d, 50); d.font("b").text(p.name).font("r").text(doc.orders[p.id]).moveDown(0.5); } }
  }, text(x), "landscape");
}
