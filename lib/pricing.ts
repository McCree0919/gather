import type { Brief, Pricing, Venue } from "./types";

export function calculatePricing(venue: Venue, day: Brief["day"]): Pricing {
  const minimumCents = Math.round(venue.minimums[day] * 100);
  const serviceChargeCents = Math.round((minimumCents * venue.serviceChargePct) / 100);
  // The service charge is part of the taxable subtotal, rounded to cents first.
  const subtotalCents = minimumCents + serviceChargeCents;
  const taxCents = Math.round((subtotalCents * venue.taxPct) / 100);

  return {
    currency: "USD",
    minimumCents,
    serviceChargeCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
  };
}
