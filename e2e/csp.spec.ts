import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/today",
  "/power-cuts",
  "/map",
  "/explained/price-cap",
  "/explained/price-cap/history/embed",
  "/power-cuts/reliability/embed",
] as const;

test.describe("content security policy", () => {
  for (const path of PAGES) {
    test(`${path} loads without CSP violations`, async ({ page }) => {
      const violations: string[] = [];
      page.on("console", (message) => {
        const text = message.text();
        if (/content security policy|csp/i.test(text) && /violat|refus/i.test(text)) {
          violations.push(text);
        }
      });
      const response = await page.goto(path, { waitUntil: "networkidle" });
      expect(response?.ok() || response?.status() === 304).toBeTruthy();
      const csp = response?.headers()["content-security-policy"] ?? "";
      expect(csp).toContain("script-src");
      expect(csp).toContain("frame-ancestors");
      if (path.endsWith("/embed")) {
        expect(csp).toContain("frame-ancestors *");
        expect(response?.headers()["x-frame-options"]).toBeUndefined();
      } else {
        expect(csp).toContain("frame-ancestors 'self'");
        expect(response?.headers()["x-frame-options"]?.toLowerCase()).toBe("sameorigin");
      }
      expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
      expect(response?.headers()["x-powered-by"]).toBeUndefined();
      expect(violations, violations.join("\n")).toEqual([]);
    });
  }
});
