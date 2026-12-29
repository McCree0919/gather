import { calculatePricing } from "./pricing";
import type { Brief, Match, MatchResponse, Space, Venue } from "./types";
import { parseGuestCount } from "./validation";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const list = new Intl.ListFormat("en-US");
const amenities: Record<string, string> = {
  accessible: "accessible facilities",
  av: "AV equipment",
  "family-friendly": "a family-friendly setting",
  "full-buyout": "a full buyout",
  "late-night": "late-night service",
  outdoor: "outdoor space",
  parking: "parking",
  "private-room": "a private room",
  rooftop: "a rooftop",
  "semi-private": "semi-private space",
};

function budgetStatus(difference: number | null): Match["budgetStatus"] {
  if (difference === null) return "unset";
  if (difference === 0) return "exact";
  return difference < 0 ? "under" : "over";
}

function explain(brief: Brief, space: Space, difference: number | null): string {
  const capacity = brief.style === "seated dinner"
    ? `${space.name} seats ${space.seatedCapacity}.`
    : `${space.name} fits ${space.standingCapacity} standing guests.`;
  const reasons = [capacity];
  // Features belong to the venue. A space that fits may be a different room.
  if (brief.mustHaves.length) {
    const features = brief.mustHaves.map((tag) => amenities[tag] ?? tag);
    reasons.push(`The venue offers ${list.format(features)}.`);
  }
  if (difference === 0) {
    reasons.push("The estimate matches your budget.");
  } else if (difference !== null) {
    const amount = dollars.format(Math.abs(difference) / 100).replace(/\.00$/, "");
    reasons.push(`The estimate is ${amount} ${budgetStatus(difference)} budget.`);
  }
  return reasons.join(" ");
}

export function matchVenues(brief: Brief, venues: Venue[]): MatchResponse {
  const guestCountUsed = parseGuestCount(brief.guests);
  const capacity = brief.style === "seated dinner" ? "seatedCapacity" : "standingCapacity";
  const budgetCents = brief.budget == null ? null : Math.round(brief.budget * 100);
  const eligible = new Map<string, Omit<Match, "rank">>();

  for (const venue of venues) {
    if (eligible.has(venue.id) || !brief.mustHaves.every((tag) => venue.tags.includes(tag))) {
      continue;
    }

    let recommendedSpace: Space | undefined;
    for (const space of venue.spaces) {
      if (space[capacity] < guestCountUsed) continue;
      // A strict comparison keeps the first listed room for equal capacities.
      if (!recommendedSpace || space[capacity] < recommendedSpace[capacity]) {
        recommendedSpace = space;
      }
    }
    if (!recommendedSpace) continue;

    const pricing = calculatePricing(venue, brief.day);
    const difference = budgetCents === null ? null : pricing.totalCents - budgetCents;
    eligible.set(venue.id, {
      ...venue,
      recommendedSpace,
      pricing,
      budgetDifferenceCents: difference,
      budgetStatus: budgetStatus(difference),
      reason: explain(brief, recommendedSpace, difference),
    });
  }

  // Guest count is constant, so sorting by room size also sorts by spare capacity.
  const ranked = [...eligible.values()].sort((a, b) =>
    a.pricing.totalCents - b.pricing.totalCents ||
    a.recommendedSpace[capacity] - b.recommendedSpace[capacity] ||
    a.id.localeCompare(b.id, "en-US")
  );
  return {
    guestCountUsed,
    eligibleCount: ranked.length,
    withinBudgetCount: budgetCents === null
      ? null
      : ranked.filter((venue) => venue.pricing.totalCents <= budgetCents).length,
    matches: ranked.slice(0, 5).map((venue, index) => ({ ...venue, rank: index + 1 })),
  };
}
