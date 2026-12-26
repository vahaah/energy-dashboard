import { expect, test } from "@playwright/test";

test("checks a postcode against reported incidents and names an uncovered operator", async ({ page }) => {
  await page.goto("/power-cuts");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Power cuts across the UK");
  await expect(page).toHaveTitle("UK power cuts now: live map by area | Grid");
  await expect(page.getByRole("heading", { name: "Check for power cuts in your area" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "By operator" })).toBeVisible();

  await page.getByLabel("Postcode", { exact: true }).fill("TW1 3");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.locator("[data-area-check=affected]")).toBeVisible();
  await expect(page.getByText("UK Power Networks covers this postcode")).toBeVisible();
  await expect(page.getByRole("link", { name: "UK Power Networks on Grid" })).toBeVisible();
  await expect(page.locator("[data-area-check=affected]").getByRole("link", { name: "Reliability by network" })).toBeVisible();
  await expect(page.locator("[data-area-check=affected]").getByRole("link", { name: "Call 105" })).toBeVisible();

  await page.getByLabel("Postcode", { exact: true }).fill("M1 1AE");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.locator("[data-area-check=uncovered]")).toBeVisible();
  await expect(page.getByText("Electricity North West's feed is not yet included on Grid.")).toBeVisible();
  await expect(page.locator("[data-area-check=uncovered]")).not.toContainText("No power cuts");
  await expect(page.getByRole("link", { name: "Official fault page" })).toHaveAttribute("href", /enwl\.co\.uk/);
  await expect(page.locator("[data-area-check=uncovered]").getByRole("link", { name: "Reliability by network" })).toBeVisible();
});

test("opens each reporting operator page", async ({ page }) => {
  await page.goto("/power-cuts/uk-power-networks");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("UK Power Networks power cuts");
  await expect(page.locator("[data-operator-page=ukpn]")).toBeVisible();
  await expect(page.getByText(/as of /i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Official fault page" })).toBeVisible();

  await page.goto("/power-cuts/national-grid-electricity-distribution");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("National Grid Electricity Distribution power cuts");

  await page.goto("/power-cuts/northern-powergrid");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Northern Powergrid power cuts");
});

test("keeps the checker usable at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/power-cuts");
  await expect(page.getByRole("heading", { name: "Check for power cuts in your area" })).toBeVisible();
  const scrollWidth = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
  expect(scrollWidth).toBeLessThanOrEqual(320);
  await page.goto("/power-cuts/uk-power-networks");
  const operatorWidth = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
  expect(operatorWidth).toBeLessThanOrEqual(320);
});
