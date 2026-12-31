# Gatemuster

Counts the guard posts for an event from a drawing of the site, and turns them into shifts, a bid, a roster and a log for the day. For event security companies in the United States. (Folder name: crowdplan.)

![The plan of a school sports night](docs/screenshots/plan-laptop.png)

## What it does

1. Start from a street, a field or a hall and move the gates, exits and areas, or draw over a picture of the site.
2. Enter the crowd, the times and the check at the gates. The lines at each gate are worked out minute by minute.
3. Go through the posts. Each has a place, hours and a reason. A **rule** comes from an official text, with a link. A **planning figure** is ours, and you can change it.
4. Approve the plan with your name. Going below a rule or a figure needs a reason, and it stays in the record.
5. Set your rates. The client gets a PDF with the drawing, the reasons and the price. Pay, cost and margin are never in it.
6. Fill the roster. Double bookings, ended licenses and missing training are shown. Each guard gets a page with their own post, and says yes or no.
7. On the day, check people in, move them and keep a log. A line can be struck out, but never erased.

Gatemuster never says that an event is safe. A named person decides, and the fire or police official has the last word.

Rules are in for New York State (outside New York City), Grand Junction and Colorado Springs in Colorado, Frederick County in Maryland, and Long Beach in California (one permit form). For any other place it says that it knows no rule.

## Run it

Node 24 or newer.

```sh
npm install
npm run build && npm start     # http://127.0.0.1:5232
npm run seed                   # optional: an account with a sample company, prints the password
```

Or `docker compose up --build`. "Open the sample company" on the home page needs no account.

Settings are in `.env.example`. All are optional on your own computer. Without `SMTP_URL`, emails are kept: `npm run outbox`. In production set `APP_URL` with https.

## Tests

```sh
npm test                               # engine, unit and API tests
npx playwright install chromium        # once, or set PW_CHANNEL=chrome
npm run test:e2e                       # whole journeys at 360 px and 1280 px, with axe
npm run typecheck
```

## What we measured

`npm run study` has two parts.

**Gates.** Arrivals were counted at four soccer matches in Bilbao in 2025. We plan the gates from three matches, then let the people of the fourth arrive as they did. 200 gate evenings, with a limit of 10 minutes.

| How the gates are staffed | Evenings over the limit | Worst wait | Lane-hours |
|---|---|---|---|
| One average rate for the whole evening (the simple way) | 198 of 200 | 42 min | 4,582 |
| Our hours, spread evenly | 193 of 200 | 39 min | 4,974 |
| Every line open all evening | 0 of 200 | 6 min | 10,752 |
| **Gatemuster** | 46 of 200 | 19 min | 4,828 |

So it is far better than an average for about the same hours, and it still misses the limit on about one evening in four. Four matches in one city are not every crowd.

**Whole events.** For 60 made-up events, keeping the highest number on duty from start to finish takes 13,120 paid hours. Our shifts take 9,854 with breaks covered, which is 25% fewer (11% to 38% for a single event). It has not been tried at a real event.

## How it is built

- `src/engine/`: arrivals, lines, posts, shifts, rules and the bid. No framework, runs in the browser.
- `src/client/`: the screens. The site is drawn from the plan.
- `src/product/`: events, approvals, rosters, the PDFs. `src/server/` is the shared base: accounts, workspaces, plans, share links.
- One Node process and one SQLite file.

**When a place changes its rules:** edit `src/engine/rules.ts`, with the new link and date, and run `npm test`. Approved plans keep what was approved.

`npm run backup` copies the database, files and secret into one folder, also while the app runs. To restore, stop the app and put them back in `DATA_DIR`. Keep the secret: guards' links are worked out from it.

`npm run pictures` takes the pictures again from a running server.

More: `docs/PRODUCT.md`, `docs/MARKET.md`, `brand/BRAND.md`, `STATUS.md`, `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
