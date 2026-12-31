import { expect, test } from "vitest";
import { readList } from "@/client/paste";

test("reads names, phones, emails, dates and roles in any order", () => {
  const { guards, unread } = readList("Name\tPhone\tEmail\nDana Fox, 555-0110, dana@example.com\nEli Park; supervisor; 2027-03-01; 555-0111\n\"Ana Ruiz\"\t03/05/27\tcrowd manager\n\nSam O'Neil, guard");
  expect(unread).toEqual([]);
  expect(guards).toEqual([
    { name: "Dana Fox", phone: "555-0110", email: "dana@example.com", lead: false, trained: false, licenseEnds: null },
    { name: "Eli Park", phone: "555-0111", email: "", lead: true, trained: false, licenseEnds: "2027-03-01" },
    { name: "Ana Ruiz", phone: "", email: "", lead: false, trained: true, licenseEnds: "2027-03-05" },
    { name: "Sam O'Neil", phone: "", email: "", lead: false, trained: false, licenseEnds: null }]);
});
test("hands back what it can't place instead of guessing", () => {
  const { guards, unread } = readList("Dana Fox, badge 4471\n555-0110\nEli Park, 13/45/2027\nAna Ruiz, 555-0112");
  expect(guards.map((g) => g.name)).toEqual(["Ana Ruiz"]);
  expect(unread).toEqual(["Dana Fox, badge 4471", "555-0110", "Eli Park, 13/45/2027"]);
});
