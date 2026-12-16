import { expect, test, type Page } from "@playwright/test";

const NARROW = [320, 375] as const;

async function headerHeight(page: Page): Promise<number> {
  const box = await page.locator("header").first().boundingBox();
  return box?.height ?? 999;
}

async function oneRow(page: Page) {
  const aligned = await page.evaluate(() => {
    const header = document.querySelector("header");
    if (!header) {
      return false;
    }
    const logo = header.querySelector("a[href='/']");
    if (!logo) {
      return false;
    }
    const logoTop = logo.getBoundingClientRect().top;
    const buttons = [...header.querySelectorAll("button")].filter((button) => button.getClientRects().length > 0);
    return buttons.every((button) => Math.abs(button.getBoundingClientRect().top - logoTop) < 8);
  });
  expect(aligned, "header controls share the logo row").toBe(true);
  expect(await headerHeight(page), "single-row header").toBeLessThanOrEqual(66);
}

test.describe("site navigation", () => {
  for (const width of NARROW) {
    test(`header stays one row at ${width}px, closed and open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/gas", { waitUntil: "networkidle" });
      await oneRow(page);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(scroll).toBeLessThanOrEqual(1);
      const menu = page.locator("[data-site-menu-toggle]");
      await expect(menu).toHaveText("☰ Menu");
      await menu.click();
      await expect(menu).toHaveText("✕ Close");
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();
      await oneRow(page);
      expect(await headerHeight(page)).toBeLessThanOrEqual(66);
    });
  }

  test("mobile menu traps focus, locks scroll, and closes back to the toggle", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/gas", { waitUntil: "networkidle" });
    const menu = page.locator("[data-site-menu-toggle]");
    await expect(menu).toBeVisible();
    await expect(menu).toHaveText("☰ Menu");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveAttribute("aria-controls", "site-menu");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
    const outside = page.getByRole("list", { name: "Outside GB" });
    await expect(outside.locator(".bg-border")).toBeVisible();
    await expect(outside.getByText("Outside GB", { exact: true })).toBeVisible();
    await expect(outside.getByRole("link", { name: "Outside GB" })).toHaveCount(0);
    await expect(outside.getByRole("link", { name: "Northern Ireland" })).toBeVisible();
    await menu.click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(menu).toHaveText("✕ Close");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await expect(dialog.getByRole("button", { name: "Close" })).toHaveCount(0);
    const gas = dialog.getByRole("link", { name: "Gas", exact: true });
    await expect(gas).toHaveAttribute("aria-current", "page");
    await expect(dialog.getByRole("link", { name: "Today" })).toBeFocused();
    await expect(gas).toHaveClass(/border-l-2/);
    await expect(gas).toHaveClass(/focus-visible:ring-2/);
    await expect(dialog.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: "Search" })).toHaveAttribute("aria-label", "Search");
    await page.evaluate(() => {
      const links = [...document.querySelectorAll<HTMLAnchorElement>("#site-menu a")];
      links.at(-1)?.focus();
    });
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Today" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await menu.click();
    await page.locator("header").getByRole("link", { name: "Grid" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeHidden();
  });

  test("desktop menus expose one current marker, and only one menu stays open", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/system/storage", { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: "Primary" });
    const system = nav.getByRole("button", { name: "System" });
    const projects = nav.getByRole("button", { name: "Projects" });
    await expect(system).toHaveAttribute("aria-expanded", "false");
    await expect(system).toHaveAttribute("aria-current", "page");
    await expect(system).toHaveClass(/decoration-2/);
    await expect(system).toHaveClass(/underline-offset-\[6px\]/);
    await expect(system).toHaveClass(/focus-visible:ring-2/);
    await expect(page.getByRole("navigation", { name: "Electricity and gas" }).getByRole("link", { name: "Storage" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("button", { name: "Search" })).toContainText("Search");
    await system.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", { name: "Electricity and gas" });
    await expect(menu).toBeVisible();
    await expect(system).toHaveAttribute("aria-expanded", "true");
    const storage = menu.getByRole("menuitem", { name: "Storage" });
    await expect(storage).toHaveAttribute("aria-current", "page");
    await expect(storage).toHaveClass(/border-l-2/);
    await expect(menu.getByRole("menuitem", { name: "Today" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(system).toBeFocused();
    await system.click();
    await expect(menu).toBeVisible();
    await projects.click();
    await expect(menu).toBeHidden();
    await expect(page.getByRole("menu", { name: "Projects and pipeline" })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(1);
    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await system.click();
    await menu.getByRole("menuitem", { name: "Gas", exact: true }).click();
    await expect(page).toHaveURL(/\/gas$/);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("the desktop row is showing at 800px and the menu takes over below it", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/gas", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(page.locator("[data-site-menu-toggle]")).toBeHidden();
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scroll).toBeLessThanOrEqual(1);
    await oneRow(page);
    await page.setViewportSize({ width: 799, height: 900 });
    await expect(page.locator("[data-site-menu-toggle]")).toHaveText("☰ Menu");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
  });
});
