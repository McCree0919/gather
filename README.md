# Gather

[Open Gather on Netlify](https://gather-boston.netlify.app/)

A venue finder for five sample events and 25 fictional Boston venues. Pick a brief to see up to five ranked options. Open a venue for the room list and an itemized estimate, or select **Compare** on two or three venues to see them side by side.

[Desktop comparison](docs/desktop-compare.webp) · [Mobile results](docs/mobile.webp) · [Mobile comparison](docs/mobile-compare.webp) · [Implementation plan](IMPLEMENTATION_PLAN.md)

![Birthday brief with ranked Boston venues, prices and a skyline illustration](docs/desktop.webp)

## Run locally

Use Node.js 24 (see `.nvmrc`) and npm. No API keys, database, or environment files are needed.

```sh
git clone https://github.com/McCree0919/gather.git
cd gather
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To run the optimized build, stop the development server and run `npm run build` followed by `npm start`.

## Explore the sample briefs

The budget switch hides over-budget matches when some options meet the target. Changing the brief clears selections. On narrow screens, swipe the comparison table or use its arrows to bring the third column into view. The venue names stay visible as you scroll.

| Brief | Eligible | Within budget | First match | Minimum total |
| --- | ---: | ---: | --- | ---: |
| 30th birthday | 5 | 2 | Somerville Brewing Hall | $2,247.00 |
| Team offsite happy hour | 4 | 0 | Dorchester Smokehouse | $1,540.80 |
| Graduation dinner | 5 | 0 | Somerville Brewing Hall | $2,247.00 |
| Engagement party | 5 | — | Harvard Square Wine Cellar | $1,926.00 |
| Holiday party | 3 | 2 | Allston Arcade Bar | $1,540.80 |

## API

`POST /api/match` accepts one brief with a USD budget in dollars. For example, run this from the project root with the app listening on port 3000.

```sh
node -e "fetch('http://localhost:3000/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(require('./briefs.json').briefs[2])}).then(r=>r.json()).then(console.log)"
```

The graduation brief sends this JSON.

```json
{
  "id": "b3",
  "occasion": "graduation dinner",
  "guests": "12 to 16",
  "day": "saturday",
  "budget": 1200,
  "mustHaves": ["accessible"],
  "style": "seated dinner"
}
```

| Field | Accepted values |
| --- | --- |
| `guests` | Positive safe integer or ordered range string such as `"12 to 16"` |
| `day` | `weekday`, `friday`, `saturday` |
| `style` | `seated dinner` or `standing reception` |
| `mustHaves` | Array of exact venue tags. An empty array imposes no tag constraint. |
| `budget` | Nonnegative dollar amount with up to two decimal places, null, or omitted |
| `id`, `occasion` | Optional strings used to identify the brief |

A successful response contains `guestCountUsed`, `eligibleCount`, `withinBudgetCount` and `matches`. Counts cover all qualifying venues before the five-result limit. A valid search with no matches returns HTTP 200 and an empty array. Invalid input returns HTTP 400 with a descriptive `error` string.

Each match includes rank, venue details, every space, the recommended space, a reason, and an itemized USD quote. Response money fields ending in `Cents` are integers. `budgetDifferenceCents` is total minus budget, so a negative number represents savings. `budgetStatus` is `under`, `exact`, `over` or `unset`.

## Decisions and trade-offs

- **One room for everyone.** The upper bound of a range is the required headcount. A venue must have every required tag and one space that fits the group in the requested layout. We recommend the smallest qualifying room, taking the first listed room on ties. Amenities belong to the venue. The data cannot confirm whether a particular room has an amenity.
- **A target budget.** Hard budget limits would leave the offsite and graduation briefs empty. The app shows the overage and keeps eligible alternatives. Zero is a real target. A missing or null budget leaves both the budget difference and the count within budget null.
- **Minimum total.** Charge service on the day’s minimum and round to the nearest cent. Apply tax to the minimum plus rounded service, round again and add the three amounts. For the birthday at Somerville Brewing Hall, $1,750 + $350 service + $147 tax = **$2,247**, leaving $753. Extra consumption can increase the final bill.
- **Predictable ranking.** Sort by total, then least spare room capacity, then venue ID. Show each venue once. This makes ties explainable but does not model taste, travel time, or availability.

## Architecture

The Next.js App Router page loads the samples from `briefs.json`. React manages the active brief, selections, filter and layout. The client cancels stale requests. The route in `app/api/match/route.ts` loads `venues.json` server-side and delegates to pure TypeScript modules in `lib/` for validation, pricing and ranking. The browser renders the returned numbers without recomputing charges.

The interface uses Tailwind, CSS, native dialogs, Lucide icons and locally bundled Newsreader and DM Sans fonts. All WebP artwork is served with the app.

## Verification

```sh
npm test
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest checks filtering, ranking, rounding, malformed input and the full ordered quotes for every sample. Playwright starts the production server on port 3180 and tests the API, all five briefs, cost details, comparison, filtering and retry at desktop and phone viewports. Set `PLAYWRIGHT_CHANNEL=chrome` to use an existing Chrome installation. Set `PLAYWRIGHT_BASE_URL` to an HTTPS deployment to run against it instead.

All 41 Vitest checks passed. All 14 Playwright checks passed locally and against the public deployment. Across the five sample briefs, the deployed API returned the same 22 ranked matches as the local build. The browser checks include a regression test for the Netlify badge overlapping comparison controls. Mobile verification used Chrome emulation.

## Deployment

Netlify builds from [`main`](https://github.com/McCree0919/gather/tree/main) on each push. Production is public. Non-production deployments require Netlify team sign-in. The build uses Node.js 24 and deploys the dynamic match endpoint as a Netlify function.

For [Netlify’s Next.js integration](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/), import this GitHub repository with `main` as the production branch, the repository root as the base, `npm run build` as the build command and `.next` as the publish directory. Keep the managed adapter enabled to serve the dynamic POST route. Static export would lose the API. No custom domain or environment secrets are required.

## AI use

Codex assisted with the design, implementation, test cases, independent code review, troubleshooting and documentation. The built-in image generator produced the Boston skyline, Beacon Hill drawing and venue photography. The catalog images and skyline were reused from an earlier Gather design for the same dataset. [Artwork prompts and attribution](docs/artwork.md) document the sources. All venues are fictional. No LLM or image generation runs in the application.

## Limitations and next steps

The UI uses sample briefs and keeps selections in memory. The API also accepts custom briefs in the documented format. This demo provides no live availability, bookings or guaranteed quotes. Next improvements would be an editable brief, shareable shortlists and verified room-level amenities and fees.

The build logs include a deprecation warning for ESLint 9. The React, import and JSX accessibility lint plugins in this lockfile still list 9 as their latest supported major. Upgrade the development tooling together when their peer requirements permit it.
