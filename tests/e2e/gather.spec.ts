import { expect, test, type Page } from "@playwright/test";
import samples from "../../briefs.json";
import type { MatchResponse } from "../../lib/types";

const expected = [
  { id: "b1", count: 5, withinBudget: 2, first: "v11", total: 224700 },
  { id: "b2", count: 4, withinBudget: 0, first: "v14", total: 154080 },
  { id: "b3", count: 5, withinBudget: 0, first: "v11", total: 224700 },
  { id: "b4", count: 5, withinBudget: null, first: "v21", total: 192600 },
  { id: "b5", count: 3, withinBudget: 2, first: "v17", total: 154080 },
];

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "Horizontal scrolling should stay inside the comparison").toBeLessThanOrEqual(1);
}

test("all five briefs show the server's ranked names and all-in prices", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  const picker = page.getByRole("combobox", { name: "Event brief" });
  const cards = page.getByRole("article");
  await expect(picker).toHaveValue("b1");
  for (const sample of expected) {
    const data = samples.briefs.find(brief => brief.id === sample.id);
    const response = await request.post("/api/match", { data });
    expect(response.status()).toBe(200);
    const result: MatchResponse = await response.json();
    expect(result.withinBudgetCount).toBe(sample.withinBudget);
    expect(result.matches).toHaveLength(sample.count);
    expect(result.matches[0].id).toBe(sample.first);
    expect(result.matches[0].pricing.totalCents).toBe(sample.total);

    if (sample.id !== "b1") await picker.selectOption(sample.id);
    await expect(cards).toHaveCount(sample.count);
    await expect(cards.locator("h3")).toHaveText(result.matches.map(m => m.name));
    for (const [index, match] of result.matches.entries()) {
      const dollars = match.pricing.totalCents / 100;
      const price = dollars.toLocaleString("en-US", {
        style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
      });
      await expect(cards.nth(index)).toContainText(price);
    }
    await checkWidth(page);
  }
  expect(errors).toEqual([]);
});

test("the deployed API rejects a reversed guest range", async ({ request }) => {
  const response = await request.post("/api/match", {
    data: { ...samples.briefs[2], guests: "16 to 12" },
  });
  expect(response.status()).toBe(400);
  expect(await response.json()).toMatchObject({ error: expect.stringMatching(/\S/) });
});

test("inspect the birthday quote by keyboard and compare, replace and clear venues", async ({ page }) => {
  await page.goto("/");
  const [hall, cellar, gallery, grill] = [
    "Somerville Brewing Hall", "Harvard Square Wine Cellar",
    "The Gallery on Tremont", "East Boston Waterfront Grill",
  ];
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const toggle = (name: string) => button("Compare " + name);
  const compare = page.getByRole("dialog", { name: "Compare venues", exact: true });
  const details = page.getByRole("dialog", { name: hall, exact: true });
  await button("Spaces & cost breakdown for " + hall).press("Enter");
  await expect(details).toBeVisible();
  for (const label of ["The Nook 2", "$1,750", "$350", "$147", "$2,247"]) {
    await expect(details).toContainText(label);
  }
  await checkWidth(page);
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();

  for (const venue of [hall, cellar, gallery]) {
    await toggle(venue).click();
    await expect(toggle(venue)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(toggle(grill)).toBeDisabled();
  await button("Compare venues").click();
  const table = compare.getByRole("table");
  await expect(table).toBeVisible();
  for (const name of [hall, cellar, gallery]) {
    await expect(table.getByRole("columnheader", { name, exact: true })).toBeVisible();
  }
  for (const label of ["The Nook 2", "Bar Lounge", "$2,247", "Private room", "$753 under budget"]) {
    await expect(table).toContainText(label);
  }
  await checkWidth(page);
  if (await button("Next venues").isVisible()) {
    await button("Next venues").click();
    await expect(button("Remove " + gallery)).toBeInViewport();
    await button("Previous venues").click();
    await expect(button("Remove " + hall)).toBeInViewport();
  }

  await button("Remove " + cellar).click();
  await expect(table).not.toContainText(cellar);
  await button("Add a venue").click();
  await toggle(grill).click();
  await button("Compare venues").click();
  await expect(table).toContainText(grill);
  await expect(table).not.toContainText(cellar);
  await compare.getByRole("button", { name: "Clear all", exact: true }).click();
  await expect(compare).toBeHidden();
  await expect(page.locator("#matches")).toBeFocused();
  for (const name of [hall, cellar, gallery, grill]) {
    await expect(toggle(name)).toHaveAttribute("aria-pressed", "false");
  }

  // The hall qualifies for both events, but selections must stay with their brief.
  await toggle(hall).click();
  await page.getByRole("combobox", { name: "Event brief" }).selectOption("b3");
  await expect(page.getByRole("heading", { name: "Dorchester Smokehouse" })).toBeVisible();
  await expect(toggle(hall)).toHaveAttribute("aria-pressed", "false");
  await checkWidth(page);
});

test("filter the list, browse affordable picks and reset on a brief change", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  const filter = page.getByRole("switch", { name: "Within budget only" });
  await expect(cards).toHaveCount(5);
  await page.getByRole("button", { name: "List view" }).click();
  await filter.click();
  await expect(cards).toHaveCount(2);
  await expect(cards.last()).toContainText("$2,696.40");
  await checkWidth(page);
  await page.getByRole("combobox").selectOption("b4");
  await expect(cards).toHaveCount(5);
  await expect(filter).toHaveCount(0);
  await expect(page.getByText("No budget set")).toBeVisible();
  await page.getByRole("button", { name: "Grid view" }).click();
  await checkWidth(page);
});

test("recover from a failed match request", async ({ page }) => {
  await page.route("**/api/match", route => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto("/");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("article")).toHaveCount(5);
});

test("the Netlify badge leaves both comparison controls reachable", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Somerville Brewing Hall", "Harvard Square Wine Cellar", "The Gallery on Tremont"]) {
    await page.getByRole("button", { name: "Compare " + name, exact: true }).click();
  }

  // Only emulate the host's overlay on loopback. Remote hosts may omit it.
  await page.evaluate(() => {
    if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
    const frame = document.createElement("iframe");
    frame.id = "nl-badge-frame";
    frame.title = "Powered by Netlify";
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:196px;height:64px;border:0;z-index:2147483647";
    document.body.append(frame);
  });

  const tray = page.getByRole("complementary", { name: "Selected venues" });
  const compare = tray.getByRole("button", { name: "Compare venues" });
  const clear = tray.getByRole("button", { name: "Clear all" });
  const dialog = page.getByRole("dialog", { name: "Compare venues" });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const control of [compare, clear]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const overlaps = await control.evaluate(button => {
        const badge = document.querySelector("#nl-badge-frame")?.getBoundingClientRect();
        if (!badge?.width || !badge.height) return false;
        const box = button.getBoundingClientRect();
        return box.left < badge.right && box.right > badge.left &&
          box.top < badge.bottom && box.bottom > badge.top;
      });
      expect(overlaps, `Badge covers ${control} at ${width}px`).toBe(false);
    }
    await compare.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  await clear.click();
  await expect(tray).toBeHidden();
});

test("event summary stays readable on narrow phones and tablets", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 780 });
    await page.getByRole("combobox").selectOption(width === 320 ? "b5" : "b1");
    await page.getByRole("button", { name: "List view" }).click();
    await expect(page.getByRole("article").first()).toBeVisible();
    const overflow = await page.locator(".brief-field, article").evaluateAll(items =>
      items.some(el => el.scrollWidth > el.clientWidth + 1));
    expect(overflow).toBe(false);
    await checkWidth(page);
  }
});
