# Gather — Venue Matching Application

## Implementation Plan

| Property | Value |
|---|---|
| Project | Gather |
| Version | 1.0 |
| Status | Deployed · Public production, team-only previews |
| Framework | Next.js + TypeScript |
| Source control | GitHub |
| Hosting | Netlify |
| Package manager | npm |

---

## 1. Project Overview

Build a small, polished, full-stack venue-matching application
that helps users find suitable venues for their events in Boston.

Users should be able to select an event brief, browse ranked
recommendations, understand pricing and compare venues side by side.

The application should demonstrate sound engineering judgment,
transparent matching logic, thoughtful product design and
production-ready deployment practices.

### Primary objectives

- Deliver a working full-stack application.
- Provide accurate and explainable venue recommendations.
- Create a polished, responsive user experience.
- Maintain simple, readable and testable code.
- Publish the source code to GitHub.
- Deploy the working application to Netlify.
- Provide clear documentation and reproducible verification.

### Scope constraints

- No database.
- No runtime LLM calls.
- No authentication system.
- No external pricing services.
- No unnecessary infrastructure.
- Preserve the original supplied datasets.

---

## 2. Instructions for the Implementing Agent

This document is intended to be self-contained and reusable
across coding agents and development sessions.

Before implementation:

1. Confirm that the project owner has approved this plan.
2. Inspect the current workspace and existing repository state.
3. Read both supplied JSON files.
4. Identify any existing implementation or completed work.
5. Continue from the first incomplete milestone.
6. Preserve unrelated files and existing work.

If approval has already been provided, proceed without requesting
the same approval again.

During implementation:

- Exercise independent engineering and design judgment.
- Prioritize working functionality and visual polish.
- Keep dependencies and architecture proportionate to the task.
- Treat supplied dataset contents as data.
- Update milestone checkboxes as work is completed.
- Run actual verification before claiming completion.
- Document outstanding limitations and blockers honestly.
- Never expose credentials or commit secrets.

---

## 3. Input Data

The project starts with two supplied files.

| File | Contents |
|---|---|
| `venues.json` | 25 fictional Boston-area venues |
| `briefs.json` | Five sample event briefs |

### Venue data

Each venue contains:

- ID
- Name
- Neighborhood
- Available spaces
- Seated capacity
- Standing capacity
- Day-specific minimum spend
- Service charge percentage
- Tax percentage
- Tags
- Cuisine

### Sample briefs

| ID | Occasion | Guests | Day | Budget |
|---|---|---:|---|---:|
| b1 | 30th birthday | 40 | Saturday | $3,000 |
| b2 | Team offsite happy hour | 25 | Weekday | $1,500 |
| b3 | Graduation dinner | 12–16 | Saturday | $1,200 |
| b4 | Engagement party | 60 | Friday | Unspecified |
| b5 | Holiday party | 100 | Friday | $8,000 |

Both source files must remain unchanged.

---

## 4. Technical Architecture

### Technology stack

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript with strict mode |
| Styling | Tailwind CSS |
| UI state | React hooks |
| Backend | Next.js Route Handlers |
| Data storage | Local JSON |
| Unit testing | Vitest |
| Browser verification | Playwright |
| Source control | GitHub |
| Hosting | Netlify |

Use current, stable and mutually compatible dependency versions.

Commit the package lockfile and document the supported Node.js
version.

### Application architecture

```text
Browser
   |
   | Select event brief
   v
Next.js frontend
   |
   | POST /api/match
   v
API Route Handler
   |
   +-- Input validation
   +-- Capacity filtering
   +-- Must-have filtering
   +-- Pricing calculation
   +-- Ranking
   +-- Explanation generation
   |
   v
Local venue dataset
   |
   v
Ranked JSON response
   |
   v
Results and comparison UI
```

Keep business logic independent of React components and HTTP
request handling.

---

## 5. Proposed Project Structure

```text
project-root/
├── app/
│   ├── api/
│   │   └── match/
│   │       └── route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── BriefSelector.tsx
│   ├── BriefSummary.tsx
│   ├── VenueCard.tsx
│   ├── VenueList.tsx
│   ├── CostBreakdown.tsx
│   ├── CompareBar.tsx
│   ├── VenueComparison.tsx
│   └── EmptyState.tsx
├── lib/
│   ├── types.ts
│   ├── validation.ts
│   ├── pricing.ts
│   ├── match.ts
│   └── formatting.ts
├── public/
│   └── images/
├── tests/
│   ├── pricing.test.ts
│   ├── match.test.ts
│   ├── api.test.ts
│   └── e2e/
├── venues.json
├── briefs.json
├── IMPLEMENTATION_PLAN.md
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.ts
├── vitest.config.mts
└── .gitignore
```

The implementing agent may adjust this structure when doing so
improves clarity or maintainability.

---

## 6. Matching Engine

### 6.1 Guest count normalization

Support both numeric guest counts and range strings.

Examples:

| Input | Required capacity |
|---|---:|
| `40` | 40 |
| `25` | 25 |
| `"12 to 16"` | 16 |

Use the upper bound of a guest range to ensure that the venue
can accommodate the maximum expected attendance.

Preserve the original range for display.

Reject malformed ranges, reversed ranges and nonpositive values.

### 6.2 Capacity filtering

Use the event style to determine the required capacity field.

| Event style | Capacity field |
|---|---|
| Seated dinner | `seatedCapacity` |
| Standing reception | `standingCapacity` |

A venue qualifies when at least one individual space can
accommodate the entire party.

Do not combine capacities across multiple spaces.

When multiple spaces qualify, recommend the smallest suitable
space to avoid unnecessary unused capacity.

Use the original catalog order to resolve equal-capacity ties.

### 6.3 Must-have filtering

Every requested must-have must be present in the venue's tags.

For example, a holiday party requiring:

```json
["full-buyout", "parking"]
```

must only return venues containing both tags.

Amenities are defined at venue level in the supplied dataset.
Avoid claiming room-specific amenities that the data cannot
establish.

### 6.4 Pricing calculation

Use the minimum spend associated with the requested day.

```text
minimum = venue.minimums[brief.day]

serviceCharge = minimum × serviceChargePct / 100

tax = (minimum + serviceCharge) × taxPct / 100

total = minimum + serviceCharge + tax
```

Calculate monetary values in integer cents.

Round the service charge to the nearest cent before calculating
tax. Round tax to the nearest cent using the same rounding rule.

#### Worked example

Somerville Brewing Hall for a Saturday event:

| Item | Amount |
|---|---:|
| Minimum spend | $1,750.00 |
| Service charge, 20% | $350.00 |
| Tax, 7% | $147.00 |
| **Total** | **$2,247.00** |

For a $3,000 budget, this venue is $753 under budget.

Display pricing as an estimated minimum total because the dataset
does not describe additional consumption or optional expenses.

### 6.5 Budget handling

Treat budget as an all-in spending target.

| Condition | Behavior |
|---|---|
| Within budget | Show amount remaining |
| Exactly on budget | Show on-budget status |
| Over budget | Show exact overage |
| Null or missing budget | Apply no budget target |
| Zero budget | Treat zero as a valid target |

Budget is a soft constraint.

Eligible venues exceeding the budget remain visible with clear
pricing information.

This decision ensures that users can still explore alternatives
when their requirements cannot be satisfied within budget.

### 6.6 Ranking

Apply the following deterministic ranking order:

1. Lowest estimated total cost.
2. Lowest unused capacity in the recommended space.
3. Venue ID in ascending order.

Return a maximum of five unique venues.

If fewer than five venues qualify, return only those venues.

Never relax capacity or must-have requirements to fill the list.

### 6.7 Match explanations

Generate short, deterministic explanations using actual venue
and brief information.

Example:

> The Nook 2 seats 50 guests, comfortably accommodating your
> party of 40. The venue offers private dining and is $753
> under budget.

Explanations should communicate:

- Why the venue qualifies.
- Which space is recommended.
- Relevant required amenities.
- Budget position, when applicable.

Avoid unsupported claims, arbitrary match percentages and
runtime AI-generated explanations.

---

## 7. API Specification

### Endpoint

```http
POST /api/match
Content-Type: application/json
```

### Example request

```json
{
  "id": "b1",
  "occasion": "30th birthday",
  "guests": 40,
  "day": "saturday",
  "budget": 3000,
  "mustHaves": ["private-room"],
  "style": "seated dinner"
}
```

### Example response structure

The following abbreviated example shows the first match.

```json
{
  "guestCountUsed": 40,
  "eligibleCount": 5,
  "withinBudgetCount": 2,
  "matches": [
    {
      "rank": 1,
      "id": "v11",
      "name": "Somerville Brewing Hall",
      "neighborhood": "Somerville",
      "cuisine": "Italian",
      "recommendedSpace": {
        "name": "The Nook 2",
        "seatedCapacity": 50,
        "standingCapacity": 60
      },
      "pricing": {
        "currency": "USD",
        "minimumCents": 175000,
        "serviceChargeCents": 35000,
        "taxCents": 14700,
        "totalCents": 224700
      },
      "budgetStatus": "under",
      "budgetDifferenceCents": -75300,
      "tags": ["accessible", "private-room"],
      "reason": "Seats 50 guests and is $753 under budget."
    }
  ]
}
```

The complete response must include all available spaces for
comparison.

Define the budget difference as total cost minus budget.

For unspecified budgets, return null for budget difference
and within-budget count.

### Validation and error handling

| Situation | Expected response |
|---|---|
| Valid request | 200 |
| No matching venues | 200 with empty matches |
| Malformed JSON | 400 |
| Invalid guest count | 400 |
| Invalid guest range | 400 |
| Unsupported event style | 400 |
| Unsupported day | 400 |
| Invalid budget | 400 |
| Unexpected server error | 500 |

Return clear and consistent JSON error responses.

---

## 8. Product Design and User Experience

### 8.1 Design direction

Working product name: **Gather**

Create a premium editorial guide to Boston event spaces. Use
custom Boston illustrations, elegant serif type and AI-generated
venue photography. Make the cost including service and tax easy
to see at every screen size.

The implementing agent has creative freedom over the final
visual design.

| Element | Direction |
|---|---|
| Background | Warm ivory and subtle neutral tones |
| Primary color | Deep forest green |
| Accent color | Coral |
| Headings | Elegant editorial serif |
| Body text | Clean, readable sans-serif |
| Imagery | Custom Boston sketches and AI-generated venue photography |
| Layout | Generous spacing and clear hierarchy |
| Motion | Subtle and purposeful transitions |

The application should feel like a finished consumer product.

Avoid excessive decoration, generic dashboard styling and
unnecessary controls.

### 8.2 Main page

The primary page should include:

- Product identity and Boston location.
- Clear introductory heading.
- Sample brief selector.
- Selected brief summary.
- Ranked venue results.
- Budget summary.
- Comparison selection controls.

### Proposed layout

```text
┌──────────────────────────────────────────────────┐
│ Gather                              Boston, MA   │
├──────────────────────────────────────────────────┤
│                                                  │
│ Find a space for your occasion.                  │
│                                                  │
│ [ 30th birthday                         ▼ ]      │
│                                                  │
│ 40 guests · Saturday · Seated dinner · $3,000    │
│ [ Private room ]                                 │
│                                                  │
├──────────────────────────────────────────────────┤
│ 5 matching venues              2 within budget   │
│                                                  │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐     │
│ │   Image    │ │   Image    │ │   Image    │     │
│ │ Venue name │ │ Venue name │ │ Venue name │     │
│ │ Location   │ │ Location   │ │ Location   │     │
│ │ Total cost │ │ Total cost │ │ Total cost │     │
│ │ Reason     │ │ Reason     │ │ Reason     │     │
│ │ □ Compare  │ │ □ Compare  │ │ □ Compare  │     │
│ └────────────┘ └────────────┘ └────────────┘     │
│                                                  │
├──────────────────────────────────────────────────┤
│ 3 venues selected            [ Compare venues ]  │
└──────────────────────────────────────────────────┘
```

### 8.3 Brief selection

- Default to the first sample brief.
- Support switching between all five briefs.
- Automatically request new results when the brief changes.
- Present guest ranges in their original form.
- Display an unspecified budget as "No budget set".
- Clear comparison selections when switching briefs.
- Prevent outdated API responses from replacing current results.

### 8.4 Venue cards

Each result should display:

- Ranking.
- Venue image or illustration.
- Venue name.
- Neighborhood.
- Cuisine.
- Recommended space.
- Relevant capacity.
- Estimated total cost.
- Budget status.
- Match explanation.
- Relevant amenities.
- Comparison control.

Provide an expandable or otherwise accessible cost breakdown.

### 8.5 Venue imagery

Use visually consistent, locally stored assets when possible.

Because the supplied venues are fictional, imagery should be
treated as illustrative.

Ensure that all assets have appropriate usage rights.

Document asset sources or AI-generated imagery in the README.

Avoid runtime dependencies on third-party image services.

---

## 9. Venue Comparison

Users must be able to compare up to three venues side by side.

### Interaction requirements

- Select or deselect individual venues.
- Display the current selection count.
- Allow comparison of two or three venues.
- Prevent selection of a fourth venue.
- Explain the selection limit clearly.
- Remove individual venues from comparison.
- Clear all selections.
- Return to browsing without losing the selected brief.

### Comparison fields

| Attribute | Venue A | Venue B | Venue C |
|---|---|---|---|
| Venue name | | | |
| Neighborhood | | | |
| Recommended space | | | |
| All available spaces | | | |
| Seated capacity | | | |
| Standing capacity | | | |
| Minimum spend | | | |
| Service charge | | | |
| Tax | | | |
| Total cost | | | |
| Budget difference | | | |
| Tags | | | |
| Match reasons | | | |

Highlight meaningful differences such as the lowest total cost.

Keep comparison rows aligned and easy to scan.

---

## 10. Responsive Design and Accessibility

### Desktop

- Three-column result layout where space permits.
- Comfortable reading width.
- Full side-by-side comparison.

### Tablet

- Two-column venue layout.
- Adaptive spacing and controls.
- Accessible comparison navigation.

### Mobile

- Single-column venue cards.
- Touch-friendly interaction targets.
- Sticky comparison controls.
- Horizontally scrollable comparison where necessary.
- Clear venue identification while scrolling.
- No unintended page-level horizontal overflow.

### Accessibility

- Semantic HTML.
- Keyboard-accessible interactions.
- Visible focus indicators.
- Appropriate text contrast.
- Accessible form controls and labels.
- Meaningful image alternatives.
- Budget statuses communicated through text and color.
- Reduced-motion support where applicable.

### Application states

Design and implement:

- Loading state.
- Empty results.
- API error with retry.
- No budget specified.
- All venues over budget.
- Fewer than five qualifying venues.
- Maximum comparison selection reached.

---

## 11. Expected Results for Supplied Briefs

The following are expected outcomes derived from the supplied
dataset and proposed matching rules.

These must be verified against the implemented application.

| Brief | Eligible | Within budget |
|---|---:|---:|
| 30th birthday | 5 | 2 |
| Team offsite happy hour | 4 | 0 |
| Graduation dinner | 5 | 0 |
| Engagement party | 5 | No target |
| Holiday party | 3 | 2 |

### Expected first-ranked venues

| Brief | Venue | Estimated total |
|---|---|---:|
| b1 | Somerville Brewing Hall | $2,247.00 |
| b2 | Dorchester Smokehouse | $1,540.80 |
| b3 | Somerville Brewing Hall | $2,247.00 |
| b4 | Harvard Square Wine Cellar | $1,926.00 |
| b5 | Allston Arcade Bar | $1,540.80 |

A strict budget filter would leave two sample briefs with no
results and prevent three-way comparison for every budgeted
sample brief.

This supports the proposed soft-budget approach.

---

## 12. Automated Testing

Use Vitest to test business logic independently from the UI.

### Pricing tests

- [x] Correct weekday minimum.
- [x] Correct Friday minimum.
- [x] Correct Saturday minimum.
- [x] Service charge calculated on minimum.
- [x] Tax calculated on minimum plus service.
- [x] Correct rounding of fractional cents.
- [x] Correct final total.
- [x] Exact-budget calculation.
- [x] Over-budget calculation.
- [x] Missing budget handling.
- [x] Zero-budget handling.

### Filtering tests

- [x] Exact capacity boundary.
- [x] Insufficient capacity by one guest.
- [x] Seated capacity selection.
- [x] Standing capacity selection.
- [x] Guest range upper bound.
- [x] Multiple spaces with one qualifying room.
- [x] Room capacities cannot be combined.
- [x] All must-have tags are required.
- [x] Missing required tags exclude a venue.
- [x] Smallest suitable room is recommended.
- [x] Empty results.
- [x] Maximum of five results.
- [x] Deterministic ranking and tie-breaking.

### API tests

- [x] Valid request returns ranked matches.
- [x] Malformed JSON returns 400.
- [x] Invalid guest range returns 400.
- [x] Unsupported style returns 400.
- [x] Unsupported day returns 400.
- [x] Invalid budget returns 400.
- [x] Empty result set returns 200.
- [x] All five sample briefs return expected outcomes.

Use synthetic fixtures where the supplied dataset does not
exercise a required edge case.

Expected test values should be established independently of
the implementation being tested.

---

## 13. Local Verification

Provide npm scripts supporting the following commands:

```bash
npm ci
npm run dev
npm run test
npm run lint
npm run typecheck
npm run build
npm run start
```

The test command should run once and exit.

### Required verification

- [x] Clean dependency installation succeeds.
- [x] All automated tests pass.
- [x] Lint passes.
- [x] TypeScript checks pass.
- [x] Production build succeeds.
- [x] Production server starts successfully.
- [x] API works against the production build.
- [x] No unresolved browser console errors.
- [x] No broken local assets.

### Browser verification

Use Playwright or an equivalent real browser environment.

| Device | Suggested viewport |
|---|---|
| Desktop | 1440 × 900 |
| Laptop | 1280 × 800 |
| Tablet | 768 × 1024 |
| Mobile | 390 × 844 |
| Narrow mobile | 320 × 700 |

Verify desktop and mobile at minimum.

### User journeys

- [x] Load the application.
- [x] Switch between all five briefs.
- [x] Verify matching results.
- [x] Inspect pricing breakdowns.
- [x] Verify displayed prices against API responses.
- [x] Select three venues.
- [x] Attempt to select a fourth venue.
- [x] Open the comparison experience.
- [x] Remove and replace a venue.
- [x] Clear selections.
- [x] Switch briefs during browsing.
- [x] Verify keyboard navigation.
- [x] Inspect layout, text wrapping and overflow.

Capture representative desktop and mobile screenshots.

Fix discovered issues and rerun affected checks.

---

## 14. GitHub Source Control

### Repository information

Resolve these values before publishing.

| Setting | Value |
|---|---|
| GitHub owner | McCree0919 |
| Repository name | gather |
| Repository URL | https://github.com/McCree0919/gather |
| Repository visibility | Public |
| Production branch | `main` |

### Repository workflow

- [x] Inspect the current Git repository state.
- [x] Verify the intended GitHub repository.
- [x] Verify authenticated access.
- [x] Inspect existing remote branches and history.
- [x] Initialize or connect the repository as appropriate.
- [x] Configure `.gitignore`.
- [x] Review staged changes.
- [x] Create meaningful commits.
- [x] Push the tested application.
- [x] Verify the remote commit SHA.
- [x] Record the final repository URL.

If the repository does not exist, resolve the intended name
and visibility with the owner before creating it.

Respect existing branch protections and pull request workflows.

Do not force-push or overwrite existing repository history.

### Files to include

- Application source code.
- Supplied JSON datasets.
- Tests.
- Public assets.
- Package lockfile.
- Configuration files.
- README.md.
- IMPLEMENTATION_PLAN.md.

### Files to exclude

```gitignore
node_modules/
.next/
out/
.netlify/
coverage/
playwright-report/
test-results/
.env*
!.env.example
*.log
*.tsbuildinfo
.DS_Store
*.zip
```

### Suggested commit structure

```text
chore: initialize Next.js TypeScript project
feat: implement venue matching and pricing engine
feat: add venue matching API
test: cover pricing filtering and API behavior
feat: build responsive venue discovery interface
feat: implement venue comparison
docs: document setup assumptions and deployment
```

Adjust commit granularity to reflect the actual implementation.

---

## 15. Netlify Deployment

### Deployment objective

Host the full-stack Next.js application on Netlify with a
working production API and automatic deployments from GitHub.

### Deployment configuration

| Setting | Value |
|---|---|
| Hosting provider | Netlify |
| Source provider | GitHub |
| Repository | McCree0919/gather |
| Production branch | main |
| Framework | Next.js |
| Build command | `npm run build` |
| Publish directory | `.next` |
| Node.js version | 24 (from .nvmrc) |
| Runtime environment variables | None expected |
| Custom domain | Out of scope unless requested |

### 15.1 Framework compatibility

Use Netlify's supported Next.js integration and managed
OpenNext adapter.

The deployment must support:

- Next.js App Router.
- Server-side Route Handlers.
- POST /api/match.
- Local JSON imports.
- Static assets.
- Image optimization where used.

Do not configure static export because the application
requires a server-side POST endpoint.

Prefer automatic framework detection and minimal configuration.

Only introduce netlify.toml when it provides a concrete benefit.

### 15.2 Deployment workflow

```text
Local implementation
        |
        v
Automated tests and verification
        |
        v
GitHub push
        |
        v
Netlify build
        |
        +-- Pull request deploy preview
        |
        v
Production deployment
        |
        v
Live verification
```

### 15.3 Deployment tasks

- [x] Verify the intended Netlify account and team.
- [x] Check for an existing Netlify project.
- [x] Connect the GitHub repository.
- [x] Configure the production branch.
- [x] Verify framework detection.
- [x] Verify build settings.
- [x] Confirm compatible Node.js version.
- [x] Enable Git-based continuous deployment.
- No pull request was opened for this initial release. Preview builds were not exercised.
- [x] Trigger or monitor the initial deployment.
- [x] Inspect build logs.
- The production build completed without errors. ESLint 9 printed a development dependency deprecation warning.
- [x] Record the production URL.

Avoid introducing paid services or upgrading account plans
without authorization.

### 15.4 Production verification

A successful build alone does not establish that the
application works in production.

Verify the deployed application directly.

- [x] Production HTTPS URL is accessible without sign-in.
- [x] Homepage loads correctly.
- [x] Styles and imagery load correctly.
- [x] POST /api/match works in production.
- [x] All five briefs return expected results.
- [x] Invalid requests return appropriate errors.
- [x] Pricing matches local calculations.
- [x] Three-venue comparison works.
- [x] Desktop layout is correct.
- [x] Mobile layout is correct.
- [x] Page refresh works.
- [x] No unresolved function errors.
- [x] Deployed commit matches the intended GitHub commit.

### 15.5 Deployment references

Consult current official documentation during implementation.

- https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/
- https://docs.netlify.com/build/frameworks/overview/#nextjs
- https://docs.netlify.com/start/choose-your-path/
- https://docs.netlify.com/deploy/deploy-types/deploy-previews/

---

## 16. README Requirements

Create a professional README.md suitable for technical review
and GitHub visitors.

### Required sections

1. Project title and overview.
2. Live demo link.
3. Application screenshots.
4. Main features.
5. Technology stack.
6. Prerequisites.
7. Installation instructions.
8. Local development.
9. Production build instructions.
10. Testing instructions.
11. API documentation.
12. Architecture overview.
13. Matching algorithm.
14. Pricing calculations.
15. Guest range handling.
16. Missing budget handling.
17. Ranking rationale.
18. Assumptions and trade-offs.
19. AI usage disclosure.
20. Netlify deployment.
21. Known limitations.
22. Future improvements.

### AI usage disclosure

Clearly document how AI tools were used during development.

Include applicable activities such as:

- Planning.
- Architecture decisions.
- Code generation.
- UI design.
- Test generation.
- Debugging.
- Documentation.
- Illustrative image generation.

Describe actual usage accurately.

Explicitly state that the application does not make runtime
LLM calls.

### Known limitations

Discuss relevant limitations, including:

- Fictional, static venue data.
- No real-time availability.
- Venue-level amenity information.
- Single-space capacity assumptions.
- Estimated minimum spending.
- Deterministic ranking.
- No booking or reservation functionality.

### Potential future improvements

- Custom event brief creation.
- User-adjustable ranking preferences.
- Map-based venue exploration.
- Real-time availability.
- Additional event layouts.
- Saved shortlists.
- Shareable comparisons.
- More detailed pricing models.

Keep these improvements outside the initial implementation
unless all required functionality is complete and additional
work is justified.

---

## 17. Implementation Milestones

### Phase 1 — Project initialization

- [x] Confirm implementation approval.
- [x] Inspect workspace.
- [x] Verify datasets.
- [x] Configure Next.js and TypeScript.
- [x] Configure Tailwind CSS.
- [x] Configure testing tools.
- [x] Define shared types.

### Phase 2 — Matching engine

- [x] Implement guest normalization.
- [x] Implement capacity filtering.
- [x] Implement must-have filtering.
- [x] Implement pricing calculations.
- [x] Implement budget handling.
- [x] Implement deterministic ranking.
- [x] Implement match explanations.

### Phase 3 — API and testing

- [x] Implement POST /api/match.
- [x] Implement input validation.
- [x] Implement error responses.
- [x] Add pricing tests.
- [x] Add filtering tests.
- [x] Add API tests.
- [x] Verify sample brief outcomes.

### Phase 4 — Visual design

- [x] Establish visual identity.
- [x] Create typography and spacing system.
- [x] Prepare illustrative assets.
- [x] Build page layout.
- [x] Build brief selector.
- [x] Build venue cards.
- [x] Build cost breakdown.

### Phase 5 — Interaction and responsiveness

- [x] Implement comparison selection.
- [x] Implement comparison view.
- [x] Implement responsive layouts.
- [x] Implement loading and error states.
- [x] Improve accessibility.
- [x] Refine visual details.

### Phase 6 — Local quality assurance

- [x] Run automated tests.
- [x] Run lint.
- [x] Run TypeScript checks.
- [x] Run production build.
- [x] Verify production server.
- [x] Verify desktop interface.
- [x] Verify mobile interface.
- [x] Resolve discovered issues.
- [x] Capture screenshots.

### Phase 7 — Documentation and GitHub

- [x] Complete README.
- [x] Review repository contents.
- [x] Verify .gitignore.
- [x] Review staged changes.
- [x] Commit implementation.
- [x] Push to GitHub.
- [x] Verify remote repository.

### Phase 8 — Netlify deployment

- [x] Connect GitHub repository.
- [x] Configure deployment.
- [x] Deploy application.
- [x] Inspect deployment logs.
- [x] Verify live API.
- [x] Verify live desktop interface.
- [x] Verify live mobile interface.
- [x] Record production URL.

### Phase 9 — Final delivery

- [x] Update README with verified live URL.
- [x] Verify the deployed application commit against GitHub.
- [x] Prepare clean source archive.
- [x] Verify archive contents.
- [x] Document outstanding limitations.
- [x] Provide final verification report in Section 19.

---

## 18. Definition of Done

The project is complete when all required acceptance criteria
have been satisfied.

### Functional acceptance

- [x] All five sample briefs can be selected.
- [x] Capacity filtering is correct.
- [x] Must-have filtering is correct.
- [x] Guest ranges are handled correctly.
- [x] Missing budgets are handled correctly.
- [x] Pricing includes service charges and tax.
- [x] Results are ranked deterministically.
- [x] No more than five venues are returned.
- [x] Every result includes a meaningful explanation.
- [x] Users can compare three venues side by side.
- [x] Comparison includes spaces, costs, tags and reasons.

### Technical acceptance

- [x] TypeScript checks pass.
- [x] Automated tests pass.
- [x] Lint passes.
- [x] Production build passes.
- [x] API validation works.
- [x] No database dependency.
- [x] No runtime LLM dependency.
- [x] Original datasets remain unchanged.

### Design acceptance

- [x] Consistent visual identity.
- [x] Clear information hierarchy.
- [x] Responsive desktop layout.
- [x] Responsive mobile layout.
- [x] Accessible controls.
- [x] No broken assets.
- [x] No unintended layout overflow.
- [x] Real browser verification completed.

### Delivery acceptance

- [x] Source code is available on GitHub.
- [x] Repository contains complete setup documentation.
- [x] Netlify production deployment is successful.
- [x] Live API functionality is verified.
- [x] Git-based continuous deployment is configured.
- [x] Final repository and production URLs are documented.
- [x] Any unfinished work is explicitly reported.

---

## 19. Final Deliverables

The implementing agent should provide:

1. Complete application source code.
2. GitHub repository URL.
3. Final verified commit SHA.
4. Live Netlify production URL.
5. README.md.
6. IMPLEMENTATION_PLAN.md.
7. Automated test suite.
8. Desktop screenshots.
9. Mobile screenshots.
10. Comparison screenshots.
11. Clean submission ZIP.
12. Verification summary.
13. Known limitations and unfinished items.

### Release verification

| Verification | Result |
|---|---|
| Automated tests | 41 Vitest checks passed locally. The 14 Playwright checks passed against both the local build and the public site. |
| Lint | Passed |
| TypeScript | Passed |
| Production build | Passed |
| Desktop verification | Passed at 1440, 1280 and 768 px |
| Mobile verification | Passed at 390 and 320 px in Chrome emulation |
| GitHub push | Verified on main. The application commit below was automatically built and published by Netlify. |
| Netlify deployment | Published via GitHub with Next.js Runtime 5.16.13 |
| Live API verification | All 22 ranked matches across five briefs were identical to local responses. Invalid JSON and reversed ranges returned 400. An impossible headcount returned 200 with no matches. |

| Resource | Value |
|---|---|
| GitHub repository | https://github.com/McCree0919/gather |
| Application commit | [3c1e1fb](https://github.com/McCree0919/gather/commit/3c1e1fb33e9a37780f5e378d2d6068fcb372922e) |
| Live application | https://gather-boston.netlify.app/ |
| Source archive | gather.zip, generated with git archive from the release commit |

Production is public. Netlify team sign-in is required for non-production deployments. The first public check identified a hosting badge that covered the Compare button. Gather now leaves room for the badge and checks that both comparison controls remain reachable at five widths. See the [README](README.md) for assumptions, tests and remaining limitations.

---

## 20. Engineering Priorities

When making implementation decisions, prioritize the following
in descending order:

1. Functional correctness.
2. Accurate and transparent pricing.
3. Working end-to-end user experience.
4. Visual polish and responsive design.
5. Code readability and maintainability.
6. Automated testing.
7. Reliable production deployment.
8. Clear documentation.

Keep the application focused, professional and straightforward
to explain during a technical interview.

Avoid unnecessary feature expansion until all acceptance
criteria have been met.
