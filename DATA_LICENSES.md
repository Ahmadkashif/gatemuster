# Data and licences

- **Arrivals** (`src/engine/measured.ts`): García and others, "Simulation Modelling Practice and Theory" 149 (2026) 103279, [open copy](https://bird.bcamath.org/handle/20.500.11824/2169), CC BY 4.0. Four football matches at San Mamés, Bilbao, in 2025, about 194,600 home supporters. We read the share of arrivals for each minute off figure 4(a) and rounded them, so they are close to the paper's data but not the same. Credit is given on the page "The numbers".
- **Rules** (`src/engine/rules.ts`): short tables and sentences in our own words, each with its link and the date we read it. No code text ships with the product. Sources: [New York State](https://www.dhses.ny.gov/crowd-manager-training), [Grand Junction](https://www.gjcity.org/DocumentCenter/View/6457/Crowd-Manager-Referenced-Standards), [Colorado Springs](https://coloradosprings.gov/fire-department/page/occ-specific-requirements), [Frederick County](https://www.frederickcountymd.gov/2232/Crowd-Management-Training), [Long Beach](https://longbeach.gov/globalassets/special-events--filming/media-library/documents/occasional-event-permits/oep-application-2021).
- **Upper limit for one line**: 660 people an hour, from the [Sports Grounds Safety Authority](https://sgsa.org.uk/physical-factors/circulation/ingress/) in the UK. We use the number only.
- **Planning figures** (`src/engine/plan.ts`): our own starting points, not measured.
- **Sample company** (`src/product/seed.ts`): made up by us. Phone numbers are 555-01xx and addresses are at example.com.
- **Overpass** (`public/overpass*.woff2`): SIL Open Font License 1.1, from the package `@fontsource-variable/overpass`.
- **Gatemuster Sheet** (`src/product/fonts/`): made from Overpass for the PDFs at two weights, and renamed. Same licence: `src/product/fonts/OFL.txt`.
- **Code packages**: listed in `package-lock.json`. No model ships with the product.
