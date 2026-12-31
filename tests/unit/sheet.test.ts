import { expect, test } from "vitest";
import { FIGURES, plan, START, VENUES } from "@/engine";
import { needLines, needText } from "@/product/sheet";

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
