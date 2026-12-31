import type { GuardFacts } from "@/product/company";

const day = (s: string): string | null => {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s), us = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s), p = iso ? [iso[1], iso[2], iso[3]] : us ? [us[3].length === 2 ? `20${us[3]}` : us[3], us[1], us[2]] : null;
  if (!p) return null;
  const d = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`, t = Date.parse(d);
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== d ? null : d;
};
/** Reads people from a pasted list or spreadsheet. A line with a part we can't place is not guessed at: it is handed back. */
export function readList(text: string): { guards: GuardFacts[]; unread: string[] } {
  const guards: GuardFacts[] = [], unread: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split(/\t|,|;/).map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
    if (/^(name|guard|employee|full name)$/i.test(parts[0] ?? "") && !guards.length) continue;
    const g: GuardFacts = { name: "", phone: "", email: "", lead: false, trained: false, licenseEnds: null }; let bad = false;
    for (const p of parts) {
      const d = day(p);
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p) && !g.email) g.email = p;
      else if (d && !g.licenseEnds) g.licenseEnds = d;
      else if (/^\+?[\d\s().-]{7,}$/.test(p) && !/\/|\d{4}-\d\d-\d\d/.test(p) && !g.phone) g.phone = p;
      else if (/^(supervisor|lead|site lead)$/i.test(p)) g.lead = true;
      else if (/^(trained )?crowd manager$|^trained$/i.test(p)) g.trained = true;
      else if (/^(guard|officer)$/i.test(p)) { /* the usual case */ }
      else if (!g.name && /\p{L}/u.test(p) && !/\d/.test(p) && p.length <= 80) g.name = p;
      else bad = true;
    }
    if (g.name && !bad) guards.push(g); else unread.push(line.trim());
  }
  return { guards, unread };
}
