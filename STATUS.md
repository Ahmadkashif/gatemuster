# Status

Gatemuster (folder p32-crowdplan), 2026-12-31. Port 5232, tests 5332.

## Acceptance criteria

The criteria are in `docs/PRODUCT.md`. "Journey" is `tests/e2e/journey.spec.ts`, run at 360 px and 1280 px.

| # | Criterion, in short | Proof |
|---|---|---|
| 1 | A site can be drawn from a shape and corrected, on a phone and a laptop | Journey changes a gate in the drawing; `tests/api/events.test.ts` |
| 2 | The number of crowd managers matches each text, unknown places get no rule | `tests/engine/plan.test.ts`; journey "going below a rule" |
| 3 | Lines and waits agree with a person-by-person simulation | `tests/engine/core.test.ts` |
| 4 | The fewest lanes that keep the wait under the limit, or it says it can't | `tests/engine/core.test.ts` |
| 5 | Every post shows place, hours and reason, rules and figures marked apart | `tests/engine/plan.test.ts`; journey |
| 6 | Shifts respect the shortest shift and breaks, never more hours than the peak all night | `tests/engine/plan.test.ts`; `npm run study` |
| 7 | Going below a rule or a figure needs a name and a reason | `tests/api/events.test.ts`; journey "going below a rule" |
| 8 | Bid with hours, cost, price and margin; the client's copy has no pay or margin | `tests/api/events.test.ts`; journey |
| 9 | Double bookings and missing qualifications are shown | `tests/api/events.test.ts` |
| 10 | A guard's link shows only their own posts, ends, and can be switched off | `tests/api/share.test.ts`; journey |
| 11 | Check-in and notes are kept with name and time | `tests/api/events.test.ts`; journey |
| 12 | Companies can't see each other | `tests/api/isolation.test.ts` |
| 13 | Once a plan is approved, only an owner can remove the event with its approvals and log | `tests/api/finished.test.ts`; the journey "invite a colleague" |
| 14 | A new time zone leaves the day of an approval or a sent roster alone | `tests/api/today.test.ts` |

## Checks

All run on 2026-12-31 from a clean copy without `node_modules`, except Lighthouse and the walk.

- `npm test`: 13 engine tests and 100 unit and API tests pass (January 2, 2027).
- `npm run test:e2e`: 16 of 16 pass (January 2, 2027; 8 journeys at two sizes, axe WCAG 2.1 AA, no page wider than the screen).
- `npm run typecheck` and `npm run build` pass. `npm audit` finds 0 known vulnerabilities.
- `docker compose up`: builds, becomes healthy, opens the home page and the sample, and makes the crew sheet as a PDF.
- Lighthouse on the production build, for home, pricing and method: 99 or 100 for performance and 100 for accessibility, on a phone and a laptop.
- Home page weight: about 225 KB before pictures, 371 KB with those a phone loads.
- Walked as a new Colorado Springs firm on a phone: sign-up, plan, drawing, bid, a pasted guard list, roster, approve, won, send, and a larger crowd afterwards. Faults found and fixed: the price table was wider than a phone, the pasted list was cut off, a post for the rule did not say when it was changed by hand, and license dates were not in US form.
- Names on the map (January 2, 2027): an earlier version of this page called overlapping gate names fixed. In "Street fair" at 375 px two names still overlapped and a third was cut off. Now a name that would be cut off or lie on another moves to a free place. Checked in all three example sites at 375 px: `tests/unit/labels.test.ts` and the journey "every gate name on the map can be read on a phone".
- The client's PDF (January 2, 2027): a post set to 0 has no row, and a changed post names the company and not "you": `tests/unit/sheet.test.ts`, `tests/api/events.test.ts`.

## Known limits

- Not used at a real event yet. Nobody from a fire marshal's office has checked our reading of the rules, and nobody from the trade has checked our planning figures.
- On about one test evening in four the longest line still passed the limit. Arrivals come from four soccer matches in one city.
- Rules for five places. Long Beach is one permit form only. New York City has its own rules, and we don't cover them.
- One day for each event. A longer event is copied for each day.
- Weather, traffic, medical help, evacuation and police are not planned. It never says that an event is safe.
- We don't check licenses or certificates. The company enters them.
- The event day needs an internet connection. The crew sheet is the paper copy.
- Labor law on breaks and overtime differs by state. The company sets its own break and shift lengths.
- Real email sending (SMTP) and Stripe payments are written but were not tried against the real services, because we have no keys.
- One server with one SQLite file. It does not spread over several servers. English only.

## The owner must supply

- A domain, and hosting with https and a disk that is backed up. gatemuster.com and gatemuster.app gave no answer to a name lookup, which does not prove that they are free.
- A trademark check on the name "Gatemuster".
- Someone from the trade to check the planning figures in `src/engine/plan.ts`, and someone who knows fire codes to check `src/engine/rules.ts`, and to read the texts again when they change.
- An SMTP account (`SMTP_URL`, `MAIL_FROM`) and an address for the contact page (`CONTACT_EMAIL`).
- Stripe keys and two prices, to take money. Until then the trial has no end.
- A lawyer's review of `privacy` and `terms` in `src/app/(site)/` (both are drafts and lack the company's name and address).
