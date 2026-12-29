import { describe, expect, it } from "vitest";
import { POST } from "../app/api/match/route";
import { briefs } from "../briefs.json";
import type { MatchResponse } from "../lib/types";
import { venues } from "../venues.json";

function post(body: string) {
  return POST(new Request("http://localhost/api/match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  }));
}

async function matchesFor(input: unknown): Promise<MatchResponse> {
  const response = await post(JSON.stringify(input));
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  return response.json();
}

// Expected venue IDs and all-in cents calculated directly from the catalog.
const samples = [
  {
    id: "b1", guests: 40, withinBudget: 2,
    ranked: [["v11", 224700], ["v21", 269640], ["v18", 662865], ["v22", 963000], ["v07", 1044320]],
  },
  {
    id: "b2", guests: 25, withinBudget: 0,
    ranked: [["v14", 154080], ["v03", 154080], ["v24", 513600], ["v08", 522160]],
  },
  {
    id: "b3", guests: 16, withinBudget: 0,
    ranked: [["v11", 224700], ["v14", 308160], ["v13", 883820], ["v07", 1044320], ["v04", 1370670]],
  },
  {
    id: "b4", guests: 60, withinBudget: null,
    ranked: [["v21", 192600], ["v09", 192600], ["v18", 568170], ["v07", 783240], ["v19", 789125]],
  },
  {
    id: "b5", guests: 100, withinBudget: 2,
    ranked: [["v17", 154080], ["v25", 321000], ["v10", 1136340]],
  },
];

describe("POST /api/match", () => {
  it.each(samples)("returns ordered quotes and comparison data for $id", async sample => {
    const input = briefs.find(brief => brief.id === sample.id);
    const result = await matchesFor(input);
    expect(result.guestCountUsed).toBe(sample.guests);
    expect(result.eligibleCount).toBe(sample.ranked.length);
    expect(result.withinBudgetCount).toBe(sample.withinBudget);
    expect(result.matches.map(m => [m.id, m.pricing.totalCents])).toEqual(sample.ranked);
    result.matches.forEach((match, index) => {
      const venue = venues.find(v => v.id === match.id);
      expect(match.rank).toBe(index + 1);
      expect(match.spaces).toEqual(venue?.spaces);
      expect(match.tags).toEqual(venue?.tags);
      expect(match.spaces).toContainEqual(match.recommendedSpace);
      expect(match.reason).toContain(match.recommendedSpace.name);
    });
  });

  it("quotes the first birthday match with an itemized minimum and savings", async () => {
    const { matches } = await matchesFor(briefs[0]);
    expect(matches[0]).toMatchObject({
      name: "Somerville Brewing Hall",
      recommendedSpace: { name: "The Nook 2" },
      pricing: {
        currency: "USD", minimumCents: 175000, serviceChargeCents: 35000,
        taxCents: 14700, totalCents: 224700,
      },
      budgetStatus: "under",
      budgetDifferenceCents: -75300,
    });
    expect(matches[0].reason).toMatch(/private room/i);
    expect(matches[0].reason).toMatch(/\$753(?:\.00)? under budget/i);
  });

  it("omits any budget claim when the budget field is missing", async () => {
    const result = await matchesFor({ ...briefs[0], budget: undefined });
    expect(result.withinBudgetCount).toBeNull();
    expect(result.matches).toHaveLength(5);
    for (const match of result.matches) {
      expect(match.budgetStatus).toBe("unset");
      expect(match.budgetDifferenceCents).toBeNull();
      expect(match.reason).not.toMatch(/budget|saving/i);
    }
  });

  it("returns an empty success for a valid brief with no qualifying venues", async () => {
    const result = await matchesFor({ ...briefs[0], guests: 500 });
    expect(result).toMatchObject({ eligibleCount: 0, withinBudgetCount: 0, matches: [] });
  });

  it.each(['{"guests":', "null", "[]", "{}"])("rejects invalid request body %s", async body => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: expect.stringMatching(/\S/) });
  });

  it.each([
    { guests: 0 },
    { guests: -1 },
    { guests: 2.5 },
    { guests: "12 to" },
    { guests: "16 to 12" },
    { guests: "0 to 16" },
    { day: "sunday" },
    { style: "concert" },
    { budget: -1 },
    { budget: 15.555 },
    { budget: "1200" },
    { mustHaves: "av" },
    { mustHaves: ["av", 2] },
  ])("rejects invalid fields %j with an actionable error", async fields => {
    const response = await post(JSON.stringify({ ...briefs[0], ...fields }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: expect.stringMatching(/\S/) });
  });
});
