# Market

All pages were seen on 2026-12-31. "Search result" means that we read a search summary and did not open the page.

## Who buys, and how many
Owners and operations managers of small security companies that write their own bids for events, with 10 to 150 guards on call.

- United States: 11,104 establishments of security guards and patrol services (NAICS 561612) in 2023 (search result, a page that cites the Census Bureau's County Business Patterns).
- How many of them take event work, and how many bids they write in a month: **not confirmed**.

## What they use and pay now
| Product | What it does for an event | Price |
|---|---|---|
| [Semper Secure calculator](https://sempersecure.net/event-staffing-calculator) | A few questions, one number, from 1 guard for 75 to 100 guests | Free |
| [Shoreditch Security calculator](https://shoreditchsecurity.com/tools/security-guard-calculator) | A few questions, one number | Free |
| OfficerBilling | Proposals and invoices for guard companies (search result) | 14-day trial, price not seen |
| GuardsPro | Guard scheduling and reports (search result) | $5 a user a month (search result) |
| Connecteam | Shift planning for any trade (search result) | From $29 a month for the first 30 users (search result) |
| Celayix | Shift planning for security and events (search result) | $400 to $800 a month (search result) |

TrackTik, Belfry, TEAM Software and Roosted also schedule guards or event staff. We did not see their prices.

The free way is a rule of thumb and last month's spreadsheet. That is the real rival.

**Read this plainly.** Rosters, check-in and proposals are all sold already, by companies with more features than we have. We could not use these products, so we compare with what their pages say. A company that has a scheduling product it likes will not leave it for our roster.

## Where we can be better
The posts themselves. The calculators give one number for the whole evening. The scheduling products start when you already know the posts. Gatemuster works out how many people each gate, exit and block needs in each quarter of an hour, says why, and shows which numbers are a rule with its official text. The bid, the roster and the log follow from the same plan.

## What we measured
Two tests (`npm run study`), explained in the README.

- **Gates.** Planned from three real soccer matches, tried on a fourth. Staffing for the average rate let the line pass 10 minutes on 198 of 200 evenings. Gatemuster did on 46, with 5% more lane-hours. Opening every line all evening never failed, and took 2.2 times the hours.
- **Paid hours.** On 60 made-up events, 25% fewer than keeping the highest number on duty from start to finish.

A good manager already plans better than an average rate. We have not measured against one.

## Price
**All shares and costs here are our estimates.** We assume that 3,000 companies fit and can be reached in time.

| Monthly price | Share who would pay | Companies | Income a month | Left after cost to serve |
|---|---|---|---|---|
| $39 | 5% | 150 | $5,850 | $5,310 |
| **$79** | 3.5% | 105 | $8,295 | $7,917 |
| $149 | 1.7% | 51 | $7,599 | $7,415 |
| $249 | 0.7% | 21 | $5,229 | $5,153 |
| $399 | 0.2% | 6 | $2,394 | $2,372 |

![Estimated demand](demand.svg)

**Cost to serve one company: about $3.60 a month.** Card fees are about $2.60 at $79. Hosting is about $0.75 with pictures of sites, and email about $0.25.

**Supply.** With about $50 a month of fixed cost (server, domain, email), one company at $79 covers it. The larger cost is time: each new city or state means finding and reading its rule, and reading it again when the code changes.

**Chosen price:** Crew $79 a month, up to 40 guards and 6 coming events. Company $149 a month, up to 150 guards and 40 coming events. The trial lasts 14 days. The price follows the number of guards on the list, because that is how a company knows its own size. One bid of 100 guard hours at a $15 margin leaves $1,500, so one more job won in a year pays for the plan.

## The first 100 customers
Where: the public lists of licensed guard companies that many states keep, members of state associations of security companies, and the vendor lists that cities give to street fair organizers. Start in the places whose rules are in: New York State, the Colorado cities, Frederick County and Long Beach. Ask for 20 conversations before spending on advertising.

First message, for the owner to send (nobody has been contacted):

> Hi [name], when a client asks why your bid has 23 guards and not 18, what do you show them? I've made a tool that draws the site, counts every post hour by hour and writes the reasons into the proposal.
>
> Would you try it on an event you already ran, and tell me where the count is wrong? It takes about 15 minutes. There's a made-up company here if you'd like to look first: [link]

## What the owner must supply
- A domain. gatemuster.com and gatemuster.app gave no answer to a name lookup on 2026-12-31, which does not prove that they are free.
- A trademark check on "Gatemuster". One web search found no company with this name.
- Hosting with https and a disk that is backed up.
- An email sending account and an address for the contact page.
- A Stripe account and two prices, to take money.
- A lawyer's review of the privacy page and the terms, and someone from the trade or a fire marshal's office to check our reading of the rules and our planning figures.
