import type { Brief, Venue } from "../lib/types";

export const brief: Brief = {
  id: "test",
  occasion: "Reunion",
  guests: 16,
  day: "weekday",
  style: "seated dinner",
  mustHaves: ["accessible"],
  budget: 150,
};

export const venue: Venue = {
  id: "a",
  name: "Reunion Hall",
  neighborhood: "South End",
  cuisine: "Italian",
  tags: ["accessible", "av"],
  spaces: [{ name: "Parlor", seatedCapacity: 16, standingCapacity: 25 }],
  minimums: { weekday: 100, friday: 125, saturday: 175 },
  serviceChargePct: 20,
  taxPct: 7,
};
