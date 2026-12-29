export interface Brief {
  id: string;
  occasion: string;
  guests: number | string;
  day: "weekday" | "friday" | "saturday";
  budget?: number | null;
  mustHaves: string[];
  style: "seated dinner" | "standing reception";
}

export interface Space {
  name: string;
  seatedCapacity: number;
  standingCapacity: number;
}

export interface Venue {
  id: string;
  name: string;
  neighborhood: string;
  cuisine: string;
  spaces: Space[];
  minimums: Record<Brief["day"], number>;
  serviceChargePct: number;
  taxPct: number;
  tags: string[];
}

export interface Pricing {
  currency: "USD";
  minimumCents: number;
  serviceChargeCents: number;
  taxCents: number;
  totalCents: number;
}

export interface Match extends Venue {
  rank: number;
  recommendedSpace: Space;
  pricing: Pricing;
  budgetStatus: "under" | "over" | "exact" | "unset";
  /** All-in total minus the budget. A negative value is a saving. */
  budgetDifferenceCents: number | null;
  reason: string;
}

export interface MatchResponse {
  guestCountUsed: number;
  eligibleCount: number;
  withinBudgetCount: number | null;
  matches: Match[];
}
