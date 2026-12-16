import { expect, test } from "@playwright/test";

test.describe("site navigation", () => {
  test("mobile menu opens, marks the current page, and closes from the keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/gas", { waitUntil: "networkidle" });
    const menu = page.getByRole("button", { name: "Menu" });
    await expect(menu).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
    await menu.click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await expect(dialog.getByRole("link", { name: "Gas", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(dialog.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await menu.click();
    await dialog.getByRole("link", { name: "Map", exact: true }).click();
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeHidden();
  });

  test("desktop menu moves with the keyboard and marks the active section", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/system/storage", { waitUntil: "domcontentloaded" });
    const system = page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "System" });
    await expect(system).toHaveAttribute("aria-current", "true");
    await expect(page.getByRole("navigation", { name: "Electricity and gas" }).getByRole("link", { name: "Storage" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await system.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", { name: "Electricity and gas" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Today" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Gas", exact: true })).toBeFocused();
    await page.keyboard.press("Home");
    await expect(menu.getByRole("menuitem", { name: "Today" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(system).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(system).not.toBeFocused();
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
});
