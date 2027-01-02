import { expect, test } from "vitest";
import { FIGURES, plan, START, VENUES } from "@/engine";
import { clientRows, needLines, needText } from "@/product/sheet";

const p = plan(VENUES.field, { ...START, crowd: 3000 }, FIGURES);
test("the hours of a post add up to what the plan needs", () => {
  for (const x of p.posts) expect(needLines(p, x.need).reduce((n, l) => n + l.count * (l.to - l.from), 0)).toBe(x.need.reduce((a, b) => a + b, 0));
});
test("a post with many steps gets a short text with its highest number", () => {
  const need = new Array<number>(p.to - p.from).fill(0); [1, 2, 3, 5, 5, 4, 2].forEach((n, i) => { need[i] = n; });
  const text = needText(p, need);
  expect(text.split("\n")).toHaveLength(3);
  expect(text).toMatch(/^1 from .*\nUp to 5 between .*\n2 until /);
});
test("a post with few steps shows each one", () => {
  const need = new Array<number>(p.to - p.from).fill(1);
  expect(needText(p, need)).toMatch(/^1: .* to .*$/);
});

const change = (post: string, count: number) => ({ post, from: p.from, to: p.to, count });
const rows = (edits: Parameters<typeof plan>[3], company = "Harbor Guards, Inc.") => clientRows({ company, plan: plan(VENUES.street, { ...START, crowd: 2000, place: "GJ" }, FIGURES, edits) });
test("the client reads the company's name and never \"you\"", () => {
  const all = rows([change("parking:lot", 3), { own: "a", name: "First aid tent", at: null, role: "guard", from: p.from, to: p.to, count: 1 }]), why = (name: string) => all.find((r) => r[0] === name)![2];
  expect(why("Church parking lot")).toBe("Changed by Harbor Guards, Inc.\n2 for each parking area.");
  expect(why("First aid tent")).toBe("Added by Harbor Guards, Inc.");
  expect(JSON.stringify(all)).not.toMatch(/\byou\b/i);
});
test("a post that was taken out has no row for the client, and every row has its hours", () => {
  const before = rows([]), after = rows([change("parking:lot", 0)]);
  expect(before.map((r) => r[0])).toContain("Church parking lot"); expect(after.map((r) => r[0])).not.toContain("Church parking lot");
  for (const r of after) expect(r[1]).toMatch(/\d+: |from|between/);
});
test("a rule's own post stays in view for the client when nobody stands there", () => {
  const v = VENUES.hall, e = { ...START, crowd: 3000, place: "GJ" as const }, out = [...v.doors.filter((d) => d.kind === "exit").map((d) => change(`exit:${d.id}`, 0)), change("rule:trained", 0)];
  const row = clientRows({ company: "Harbor Guards", plan: plan(v, e, FIGURES, out) }).find((r) => r[0] === "Walking crowd managers")!;
  expect(row[1]).toBe("Nobody"); expect(row[2]).toMatch(/^Changed by Harbor Guards\.\nRule\. /);
});
