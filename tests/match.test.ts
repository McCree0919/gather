import { describe, expect, it } from "vitest";
import { matchVenues } from "../lib/match";
import { brief, venue } from "./fixtures";

describe("eligibility and spaces", () => {
  it("tests the high end of a range, allowing an exact fit", () => {
    expect(matchVenues({ ...brief, guests: "12 to 16" }, [venue])).toMatchObject({
      guestCountUsed: 16,
      eligibleCount: 1,
      matches: [{ recommendedSpace: { name: "Parlor" } }],
    });
    expect(matchVenues({ ...brief, guests: "12 to 17" }, [venue]).matches).toEqual([]);
  });

  it("checks the requested layout and never pools rooms", () => {
    const rooms = [
      ...venue.spaces,
      { name: "Patio", seatedCapacity: 10, standingCapacity: 20 },
    ];
    const catalog = [{ ...venue, spaces: rooms }];
    const seated = { ...brief, guests: 17 };
    const standing = { ...seated, style: "standing reception" } as const;
    expect(matchVenues(seated, catalog).matches).toEqual([]);
    expect(matchVenues(standing, catalog).matches[0].recommendedSpace.name).toBe("Patio");
    expect(matchVenues({ ...standing, guests: 26 }, catalog).matches).toEqual([]);
  });

  it("selects the smallest fitting room, breaking ties by original order", () => {
    const spaces = [
      { name: "Great Hall", seatedCapacity: 90, standingCapacity: 120 },
      { name: "Small Hall", seatedCapacity: 15, standingCapacity: 20 },
      ...venue.spaces,
      { name: "Annex", seatedCapacity: 16, standingCapacity: 18 },
    ];
    const result = matchVenues(brief, [{ ...venue, spaces }]);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].recommendedSpace.name).toBe("Parlor");
    expect(result.matches[0].spaces.map(room => room.name)).toEqual([
      "Great Hall", "Small Hall", "Parlor", "Annex",
    ]);
  });

  it("requires all tags on the same venue", () => {
    const catalog = [
      { ...venue, id: "b", tags: ["av"] },
      { ...venue, id: "c", tags: ["accessible"] },
      venue,
    ];
    const result = matchVenues({ ...brief, mustHaves: ["av", "accessible"] }, catalog);
    expect(result.matches.map(match => match.id)).toEqual(["a"]);
    expect(matchVenues({ ...brief, mustHaves: [] }, catalog).eligibleCount).toBe(3);
  });

  it("counts a repeated venue ID only once", () => {
    expect(matchVenues(brief, [venue, { ...venue }])).toMatchObject({
      eligibleCount: 1,
      withinBudgetCount: 1,
      matches: [{ id: "a", rank: 1 }],
    });
  });
});

describe("budget and ranking", () => {
  it.each([
    { budget: 150, status: "under", difference: -2160, count: 1 },
    { budget: 128.40, status: "exact", difference: 0, count: 1 },
    { budget: 128.39, status: "over", difference: 1, count: 0 },
    { budget: 0, status: "over", difference: 12840, count: 0 },
    { budget: null, status: "unset", difference: null, count: null },
  ])("preserves eligible results for a budget of $budget", ({ budget, status, difference, count }) => {
    expect(matchVenues({ ...brief, budget }, [venue])).toMatchObject({
      eligibleCount: 1,
      withinBudgetCount: count,
      matches: [{ budgetStatus: status, budgetDifferenceCents: difference }],
    });
  });

  it("sorts by total after fees, then spare capacity, then ID before taking five", () => {
    const catalog = [
      { ...venue, id: "b" },
      { ...venue, id: "f", serviceChargePct: 30 },
      { ...venue, id: "e", serviceChargePct: 25 },
      { ...venue, id: "c", spaces: [{ ...venue.spaces[0], seatedCapacity: 20 }] },
      venue,
      {
        ...venue, id: "d",
        minimums: { ...venue.minimums, weekday: 105 },
        serviceChargePct: 10,
        spaces: [{ ...venue.spaces[0], seatedCapacity: 100 }],
      },
    ];
    // d has a higher minimum but the lowest all-in price. All six fit the budget.
    for (const order of [catalog, [...catalog].reverse()]) {
      const result = matchVenues(brief, order);
      expect(result.eligibleCount).toBe(6);
      expect(result.withinBudgetCount).toBe(6);
      expect(result.matches.map(({ rank, id }) => [rank, id])).toEqual([
        [1, "d"], [2, "a"], [3, "b"], [4, "c"], [5, "e"],
      ]);
    }
  });
});
