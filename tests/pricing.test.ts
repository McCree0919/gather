import { describe, expect, it } from "vitest";
import { calculatePricing } from "../lib/pricing";
import { venue } from "./fixtures";

describe("calculatePricing", () => {
  it.each([
    { day: "weekday", minimum: 10_000, service: 2_000, tax: 840, total: 12_840 },
    { day: "friday", minimum: 12_500, service: 2_500, tax: 1_050, total: 16_050 },
    { day: "saturday", minimum: 17_500, service: 3_500, tax: 1_470, total: 22_470 },
  ] as const)("taxes the $day minimum and service together", ({ day, minimum, service, tax, total }) => {
    expect(calculatePricing(venue, day)).toMatchObject({
      currency: "USD",
      minimumCents: minimum,
      serviceChargeCents: service,
      taxCents: tax,
      totalCents: total,
    });
  });

  it("rounds service to the nearest cent before computing tax", () => {
    // Service is 184.5 cents. Tax on 1,210 cents is 60.5 cents.
    // Tax on the unrounded subtotal would be 60.475 cents and round down.
    const quote = calculatePricing({
      ...venue,
      minimums: { ...venue.minimums, weekday: 10.25 },
      serviceChargePct: 18,
      taxPct: 5,
    }, "weekday");
    expect(quote).toMatchObject({
      minimumCents: 1025,
      serviceChargeCents: 185,
      taxCents: 61,
      totalCents: 1271,
    });
  });

  it("rounds fractional cents below a half down on both lines", () => {
    const quote = calculatePricing({
      ...venue,
      minimums: { ...venue.minimums, weekday: 10.02 },
    }, "weekday");
    expect(quote).toMatchObject({
      serviceChargeCents: 200,
      taxCents: 84,
      totalCents: 1286,
    });
  });
});
