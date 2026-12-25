# Health Plan Cost Simulator

A full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer, United States) that compares sample health plans by **true annual cost** — not just the monthly premium.

> Sample/fake data only. Simplified model, labelled in the UI and API: copays count toward the out-of-pocket maximum but not the deductible; "other care" (labs, imaging, procedures) is subject to deductible, then coinsurance; out-of-pocket spending is capped at the plan maximum. Not insurance, tax, or financial advice. No employer or customer data.

## What it does

- **Four sample plans** — high-deductible (with a sample employer contribution), balanced, low-deductible, and copay-focused — each with premium, deductible, coinsurance %, primary/specialist copays, and out-of-pocket maximum.
- **Usage presets + custom inputs** — low / moderate / high use, or enter primary visits, specialist visits, and other-care spending.
- **Exact cost breakdown per plan** — annual premium, copays, deductible paid, coinsurance, capped out-of-pocket, employer contribution, **total annual cost**, **worst case** (premium + out-of-pocket max − employer contribution), and what the plan pays.
- **Ranked comparison** — lowest total first, extra cost vs the best plan, savings vs the most expensive option, "out-of-pocket max reached" flagged in text.
- **Crossover sensitivity bands** — sweeps other-care spending from $0 to $30,000 and reports which plan wins in each band. With moderate visit counts: the high-deductible plan wins up to ~$2,500 of other care, the balanced plan from ~$3,000–$10,500, and the low-deductible plan beyond ~$11,000.
- **Saved scenarios** — create/list/delete named usage scenarios through the REST API, each returned with its full comparison.
- **Accessible UI** — labelled inputs, a real results table with values in text (never colour alone), `aria-live` summary of the winning plan, visible focus states (WCAG-minded).
- **Integer-cents money** everywhere; validation with field-level errors.

Worked example (moderate use: 4 primary + 2 specialist visits, $4,000 other care): the **Sample Balanced Plan** wins at **$6,080/yr** ($3,840 premium + $240 copays + $1,500 deductible + $500 coinsurance), ahead of high-deductible $6,240, copay-focused $6,670, and low-deductible $6,770. In a low-use year the high-deductible plan wins ($3,200); in a high-use year the low-deductible plan wins ($8,570) while the high-deductible plan hits its $7,000 out-of-pocket cap. These numbers are asserted in tests.

## Tech stack

React.js + TypeScript (`src/`), Node.js REST API with zero runtime dependencies (`server/`), shared cost engine (`lib/cost.js`) used by both API and tests, HTML5/CSS3 accessible demo UI (`public/`), Node test runner (Jest/React Testing Library/Playwright-style coverage of the same logic). Money, validation, and ranking live in one tested core.

## Architecture / flowchart

![Architecture diagram](docs/architecture.svg)

```mermaid
flowchart LR
  A[Expected care use<br/>visits + other care $] --> B[Cost engine<br/>copays, deductible, coinsurance]
  B --> C[Out-of-pocket cap<br/>premium + OOP - employer]
  C --> D[Ranked plans<br/>best + worst case]
  D --> E[REST API<br/>compare + scenarios]
  E --> F[Sensitivity sweep<br/>crossover bands]
  F --> G[React / TypeScript UI<br/>accessible table]
```

## Run it

```bash
node server/server.js   # then open http://localhost:3024
npm test                # 14 tests, zero install needed
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Health check (`sampleDataOnly: true`) |
| GET | `/api/plans` | Sample plans + usage presets |
| POST | `/api/compare` | `{primaryVisits, specialistVisits, otherCareCents}` → ranked comparison + sensitivity bands (400 with field errors on invalid input) |
| GET | `/api/scenarios` | Saved scenarios, each with its comparison |
| POST | `/api/scenarios` | Create a named scenario (201, or 400 with field errors) |
| DELETE | `/api/scenarios/:id` | Delete a scenario (404 if unknown) |

Data is in-memory and resets on restart — a deliberate sample-data simplification.

## Tests

14 Node tests cover: hand-checked moderate/low/high winners and totals, exact breakdowns, out-of-pocket cap binding, zero-use cost, below-deductible behaviour, worst-case formula, ranking/savings math, sensitivity crossover bands, validation, scenario store CRUD, plan-pays remainder, and integer-cents outputs. All 14 pass.

## Contact

Venkata Lakshmi Kothapalli — vlakshmik1106@gmail.com — https://venkata-lakshmi-kothapalli.netlify.app/
