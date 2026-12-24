# Carify

[Open the live demo](https://shraiyya.github.io/Portfolio/demos/carify/)

Carify compares what seven 2024 gas, hybrid, and electric vehicles could cost over five years. Start with EPA energy ratings. Then enter dealer, service, insurance, and resale estimates to compare your actual options.

The new ownership planner runs in a browser. It requires no account, API key, or third-party service. This 2026 update was built with AI assistance.

## Running the demo

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory demo
```

Open http://127.0.0.1:8000. Python only serves files. All calculations and discovery run in the browser.

1. Find an “all wheel drive crossover” and compare the two matches.
2. Adjust gas price, mileage and the public charging share. Watch the energy estimates change.
3. Open the quote for each car. Enter purchase and resale prices, financing, maintenance, insurance, taxes, and fees. Use zero for costs that do not apply.
4. Review the breakdown and download a text report with assumptions and links to the EPA records.

## Product decisions

People comparing used cars often have a real purchase quote and an idea of annual mileage. Energy labels and dealer payments still leave gaps. This planner puts the quote, charging mix, loan interest, and resale assumptions in one calculation.

[EPA Find a Car](https://www.fueleconomy.gov/feg/Find.do?action=sbsSelect) provides vehicle efficiency and an energy cost comparison. Carify uses selected records and lets the visitor enter their own purchase and running costs. [NHTSA](https://www.nhtsa.gov/nhtsa-datasets-and-apis) provides separate recall and safety records. Carify links to the official tools so buyers can verify a specific VIN.

## Architecture

```mermaid
flowchart LR
    A[Buyer query and quote] --> B[Browser UI]
    B --> C[Alias filters and ranking]
    B --> D[Ownership cost engine]
    E[Curated EPA catalog] --> C
    E --> D
    C --> F[Matching vehicles and EPA links]
    D --> G[Cost breakdown and local export]
```

### Data and function contracts

| Function or record | Inputs | Output |
| --- | --- | --- |
| Catalog | EPA record ID, model, trim, powertrain, body and drivetrain | MPG for gasoline and hybrid, or kWh/100 mi for EVs |
| `discover(query, scenario)` | Search text, mileage and energy assumptions | Matches sorted by annual energy cost, match attributes and feedback |
| `energyCost(vehicle, scenario)` | Catalog record and annual energy assumptions | Annual USD before rounding |
| `calculate(vehicle, scenario, quote)` | Vehicle, energy assumptions and quote inputs | Five-year energy, cost breakdown, monthly payment, and a total when the quote is complete |

This static release has no HTTP API, database, account system, framework dependencies, or server keys. The catalog is small enough to version as source code. There is no database migration to run.

### Calculation

- Gas and hybrids use annual miles divided by combined MPG, multiplied by gas price.
- EVs use kWh per 100 miles and a weighted home and public electricity price. A single efficiency estimate applies to both charging sources.
- Ownership cost combines purchase price less resale value, total loan interest, energy, maintenance, insurance, taxes, and fees.
- The calculator supports loans lasting up to 60 months. It uses fixed-rate monthly amortization. Taxes and fees are paid separately.
- Comparisons use one basis at a time. If either quote is incomplete, the bars compare energy only.
- Formulas take bounded numerical inputs and reject inconsistent combinations. Enter a cash purchase by setting down payment equal to price.

## Discovery evaluation

The search expands aliases and filters verified records before ranking. Results identify which catalog attributes matched. The baseline ranks by literal tokens from the same catalog.

Run `node --test` with Node 22 or later. The tests check matching, empty results, zero-interest and amortized payments, malformed inputs, and provenance. The browser inputs and exports were also checked in Chrome at desktop size and 390 pixels wide.

The structured search reached 12 of 12 top-result agreements on authored cases, including three expected empty results. Literal overlap reached 7 of 12 on the same set. Read [the fixtures](tests/search-cases.json) to inspect the expected order. This small set exercises supported behavior. It provides no evidence of performance on unseen queries.

Failure cases include nuanced negation and ambiguous terms such as “cheap” or “family car.” Body style is not evidence of seating or cargo space. Search can flag several unsupported requests. It does not use a language model or offer personalized purchasing advice.

## Data, privacy and reliability

- Seven model-year 2024 records were checked against the [EPA and DOE digital catalog](https://www.fueleconomy.gov/feg/download.shtml) in December 2026. The snapshot is fixed. Each result links to the exact source.
- The demo uses publicly released numerical efficiency facts and model identifiers. See [EPA copyright guidance](https://www.epa.gov/web-policies-and-procedures/epa-disclaimers). The demo imports no photos, logos, or commercial datasets.
- Vehicle costs come from user inputs. The app does not look up prices, predict depreciation, assign reliability scores, or estimate repairs.
- NHTSA recalls and VIN decoding are outbound links. Model-level campaign listings and VIN-specific recall status can differ.
- Calculations and exports stay on the device. The app stores no inputs after reload and makes no third-party requests. A source link opens the agency's site.
- Static data remains available during an external API outage. Upstream links still require an internet connection.
- Review dataset terms before reusing the historical CSV. This repo does not currently declare a project-wide software license.

## Deployment

Serve the four files from `demo/` together on a static host. GitHub Pages supports non-commercial demos on public repositories within [its usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). The local demo uses no hosting account.

## Original project

The Streamlit project and code history remain in this repository. See the [original README](LEGACY_README.md) and [research paper](https://www.irjet.net/archives/V9/i9/IRJET-V9I962.pdf).

Team Captivators: Akshata Jedhe, Juee Ashtaputre, Payal Mehta, Riya Kulkarni, and Shreya Pawaskar.

The original study modeled maintenance from its research dataset. This release leaves that model available as historical work. The new planner uses current buyer-supplied inputs and published efficiency ratings.

## Changelog

- 2026 ownership planner: Added catalog search, EPA citations, side-by-side estimates, and downloadable reports.
- Next release candidates: Add reviewer-approved catalog updates, richer query evaluation, and side-by-side cost sensitivity.
