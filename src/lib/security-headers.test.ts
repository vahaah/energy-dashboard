import { describe, expect, it } from "vitest";
import {
  BASEMAP_BLOB_ORIGIN,
  contentSecurityPolicy,
  documentSecurityHeaders,
  isEmbedFramePath,
} from "@/lib/security-headers";

describe("security headers", () => {
  it("sets a static CSP that allows Next inline scripts, Plausible on this origin, and map tiles", () => {
    const csp = contentSecurityPolicy();
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("nonce-");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain(`connect-src 'self' ${BASEMAP_BLOB_ORIGIN} blob:`);
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("lets embed pages be framed and omits X-Frame-Options there", () => {
    expect(isEmbedFramePath("/explained/price-cap/history/embed")).toBe(true);
    expect(isEmbedFramePath("/power-cuts/reliability/embed")).toBe(true);
    expect(isEmbedFramePath("/")).toBe(false);
    expect(contentSecurityPolicy({ embed: true })).toContain("frame-ancestors *");
    const embed = documentSecurityHeaders({ embed: true });
    expect(embed.some((header) => header.key === "X-Frame-Options")).toBe(false);
    const page = documentSecurityHeaders();
    expect(page.find((header) => header.key === "Referrer-Policy")?.value).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(page.some((header) => header.key === "X-Frame-Options")).toBe(false);
    expect(page.find((header) => header.key === "X-Content-Type-Options")?.value).toBe("nosniff");
  });
});
