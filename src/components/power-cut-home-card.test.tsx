import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PowerCutsHomeCard } from "@/components/power-cut-home-card";
import { POWER_CUTS_DESCRIPTION, POWER_CUTS_STANDFIRST, POWER_CUTS_TITLE } from "@/lib/power-cuts/copy";
import { DESCRIPTION_MAX_CHARS, DESCRIPTION_MIN_CHARS, pageDescriptionLength } from "@/lib/site";

describe("power cuts home card", () => {
  it("links the three reporting operator pages without live copy", () => {
    const html = renderToStaticMarkup(<PowerCutsHomeCard />);
    expect(html).toContain('href="/power-cuts"');
    expect(html).toContain('href="/power-cuts/uk-power-networks"');
    expect(html).toContain('href="/power-cuts/national-grid-electricity-distribution"');
    expect(html).toContain('href="/power-cuts/northern-powergrid"');
    expect(html).toContain('href="/power-cuts/reliability"');
    expect(html).toContain("UK Power Networks");
    expect(html).toContain("National Grid Electricity Distribution");
    expect(html).toContain("Northern Powergrid");
    expect(html).toContain("105");
    expect(html).not.toMatch(/\blive\b/i);
    expect(html).not.toMatch(/real-time/i);
  });

  it("is on the homepage and today without pulling the power-cuts reader", () => {
    const home = readFileSync(resolve(process.cwd(), "src/components/dashboard.tsx"), "utf8");
    const today = readFileSync(resolve(process.cwd(), "src/app/today/page.tsx"), "utf8");
    const card = readFileSync(resolve(process.cwd(), "src/components/power-cut-home-card.tsx"), "utf8");
    expect(home).toContain("PowerCutsHomeCard");
    expect(today).toContain("PowerCutsHomeCard");
    expect(card).not.toContain("lib/power-cuts");
    expect(card).not.toContain("maplibre");
    expect(readFileSync(resolve(process.cwd(), "src/app/page.tsx"), "utf8")).toContain('export const dynamic = "force-static"');
    expect(readFileSync(resolve(process.cwd(), "src/app/page.tsx"), "utf8")).toContain("export const revalidate = 300");
  });
});

describe("power cuts search copy", () => {
  it("keeps the ranking title and tightens the description", () => {
    expect(POWER_CUTS_TITLE).toBe("UK power cuts now: live map by area | Grid");
    expect(pageDescriptionLength(POWER_CUTS_DESCRIPTION)).toBeGreaterThanOrEqual(DESCRIPTION_MIN_CHARS);
    expect(pageDescriptionLength(POWER_CUTS_DESCRIPTION)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
    expect(POWER_CUTS_DESCRIPTION).toContain("postcode");
    expect(POWER_CUTS_DESCRIPTION).toContain("UK Power Networks");
    expect(POWER_CUTS_DESCRIPTION).toContain("National Grid Electricity Distribution");
    expect(POWER_CUTS_DESCRIPTION).toContain("Northern Powergrid");
    expect(POWER_CUTS_DESCRIPTION).toContain("105");
    expect(POWER_CUTS_DESCRIPTION).not.toMatch(/\blive\b/i);
    expect(POWER_CUTS_DESCRIPTION).not.toMatch(/real-time/i);
    expect(POWER_CUTS_STANDFIRST).toContain("postcode");
    expect(POWER_CUTS_STANDFIRST).not.toMatch(/\blive\b/i);
    const page = readFileSync(resolve(process.cwd(), "src/app/power-cuts/page.tsx"), "utf8");
    expect(page).toContain("POWER_CUTS_TITLE");
    expect(page).toContain("POWER_CUTS_STANDFIRST");
    expect(page).toContain("lead=");
    expect(page).not.toContain('path: "/power-cuts/"');
  });
});
