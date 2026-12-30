import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("allows the site, blocks /api/, and points at the sitemap", () => {
    const result = robots();
    expect(result.rules).toEqual([{ userAgent: "*", allow: ["/", "/api/snapshots"], disallow: ["/api/"] }]);
    expect(JSON.stringify(result.rules)).not.toContain("/api/generation");
    expect(JSON.stringify(result.rules)).not.toContain("/api/prices");
    expect(result.sitemap).toBe("https://grid.vahaah.com/sitemap.xml");
    expect(result.host).toBeUndefined();
  });
});
