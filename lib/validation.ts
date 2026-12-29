import type { Brief } from "./types";

export class BriefValidationError extends Error {}

function isUsdAmount(value: unknown): value is number {
  if (typeof value !== "number" || value < 0) return false;
  // Test the round trip to accept amounts like 0.29 despite binary float noise.
  const cents = Math.round(value * 100);
  return Number.isSafeInteger(cents) && cents / 100 === value;
}

export function parseGuestCount(guests: Brief["guests"]): number {
  if (typeof guests === "number" && Number.isSafeInteger(guests) && guests > 0) {
    return guests;
  }

  if (typeof guests === "string") {
    const range = /^(\d+)\s+to\s+(\d+)$/i.exec(guests.trim());
    if (range) {
      const lower = Number(range[1]);
      const upper = Number(range[2]);
      if (lower > 0 && lower <= upper && Number.isSafeInteger(upper)) {
        return upper;
      }
    }
  }

  throw new BriefValidationError('Guests must be a positive whole number or a range like "12 to 16".');
}

export function parseBrief(input: unknown): Brief {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new BriefValidationError("Send one event brief as a JSON object.");
  }

  const { id = "", occasion = "", guests, style, day, budget = null, mustHaves } =
    input as Record<string, unknown>;

  if (typeof id !== "string" || typeof occasion !== "string") {
    throw new BriefValidationError("The brief ID and occasion must be strings when supplied.");
  }
  if (typeof guests !== "number" && typeof guests !== "string") {
    throw new BriefValidationError("Specify a guest count or range.");
  }
  parseGuestCount(guests);
  if (style !== "seated dinner" && style !== "standing reception") {
    throw new BriefValidationError('Style must be "seated dinner" or "standing reception".');
  }
  if (day !== "weekday" && day !== "friday" && day !== "saturday") {
    throw new BriefValidationError('Day must be "weekday", "friday" or "saturday".');
  }
  if (budget !== null && !isUsdAmount(budget)) {
    throw new BriefValidationError("Budget must be a nonnegative USD amount with at most two decimals, or null.");
  }
  if (
    !Array.isArray(mustHaves) ||
    !mustHaves.every((tag) => typeof tag === "string" && tag.trim().length > 0)
  ) {
    throw new BriefValidationError("mustHaves must be an array of nonempty tag names.");
  }

  return {
    id,
    occasion,
    guests,
    style,
    day,
    budget,
    mustHaves: [...new Set(mustHaves.map((tag: string) => tag.trim()))],
  };
}
