import type { Match } from "./types";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function money(cents: number) {
  return usd.format(cents / 100).replace(/\.00$/, "");
}

export function tagLabel(tag: string) {
  if (tag === "av") return "AV equipment";
  if (tag === "semi-private" || tag === "family-friendly" || tag === "late-night") return capitalize(tag);
  return capitalize(tag.replaceAll("-", " "));
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function budgetText(match: Match) {
  if (match.budgetDifferenceCents === null) return "No budget set";
  if (!match.budgetDifferenceCents) return "On budget";
  return `${money(Math.abs(match.budgetDifferenceCents))} ${match.budgetStatus} budget`;
}
