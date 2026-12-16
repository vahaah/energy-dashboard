import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SitePrimaryNav } from "@/components/site-primary-nav";
import { hereLabel } from "@/lib/site-nav";

describe("primary nav", () => {
  it("marks the active route with aria-current and omits hidden routes", () => {
    const home = renderToStaticMarkup(<SitePrimaryNav pathname="/" idPrefix="test" />);
    expect(home).toContain(">System<");
    expect(home).toContain(">Projects<");
    expect(home).toContain(">Prices<");
    expect(home).toContain(">Reliability<");
    expect(home).toContain(">Explain<");
    expect(home).toContain(">Data<");
    expect(home.indexOf(">System<")).toBeLessThan(home.indexOf(">Projects<"));
    expect(home.indexOf(">Projects<")).toBeLessThan(home.indexOf(">Prices<"));
    expect(home.indexOf(">Prices<")).toBeLessThan(home.indexOf(">Reliability<"));
    expect(home.indexOf(">Reliability<")).toBeLessThan(home.indexOf(">Explain<"));
    expect(home.indexOf(">Explain<")).toBeLessThan(home.indexOf(">Data<"));
    expect(home).not.toContain('aria-current="page"');
    expect(home).not.toContain('href="/system/constraints"');
    expect(home).not.toContain('href="/system/storage"');
    expect(home).not.toContain('href="/system/generation"');
    expect(home).not.toContain('href="/today"');
    expect(home).toContain("flex-nowrap");
    expect(home).not.toContain("flex-wrap");

    const directory = renderToStaticMarkup(<SitePrimaryNav pathname="/directory/identifiers" idPrefix="test" />);
    expect(directory).toMatch(/<button[^>]*aria-current="page"[^>]*>Data/);
    expect(directory).toContain("decoration-2");
    expect(directory).toContain("underline-offset-[6px]");
    expect(directory.match(/aria-current="page"/g)?.length).toBe(1);

    const storage = renderToStaticMarkup(<SitePrimaryNav pathname="/system/storage" idPrefix="test" />);
    expect(storage).toMatch(/<button[^>]*aria-current="page"[^>]*>System/);
    expect(storage.match(/aria-current="page"/g)?.length).toBe(1);
    expect(storage).not.toMatch(/aria-current="page"[^>]*>Projects/);
  });

  it("exposes a keyboard menu button when a system route is rendered", () => {
    const source = readFileSync(resolve(import.meta.dirname, "./site-primary-nav.tsx"), "utf8");
    expect(source).toContain('aria-haspopup="menu"');
    expect(source).toContain("aria-expanded");
    expect(source).toContain('role="menu"');
    expect(source).toContain('role="menuitem"');
    expect(source).toContain("menuKeyMotion");
    expect(source).toContain("ChevronDown");
    expect(source).toContain("flex-nowrap");
    const topBar = readFileSync(resolve(import.meta.dirname, "./site-top-bar.tsx"), "utf8");
    expect(topBar).toContain('aria-haspopup="dialog"');
    expect(topBar).toContain("min-[800px]:hidden");
    expect(topBar).toContain("hidden min-w-0 flex-1 min-[800px]:block");
    expect(topBar).toContain("data-site-menu-toggle");
    expect(topBar).toContain("☰ Menu");
    expect(topBar).toContain("✕ Close");
    expect(topBar).toContain("flex-nowrap");
    expect(topBar).toContain("h-16");
    expect(topBar).not.toContain("overflow-x-auto");
    expect(hereLabel("/gas", "Gas")).toBe("Gas");
    expect(hereLabel("/", "Today")).toBeNull();
    expect(hereLabel("/privacy", "Privacy")).toBe("Privacy");
    expect(hereLabel("/system/storage", "Storage")).toBe("Storage");
  });
});
