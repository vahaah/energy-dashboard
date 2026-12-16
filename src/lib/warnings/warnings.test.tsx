import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WarningsBoard } from "@/components/warnings/warnings-board";
import { DESCRIPTION_MAX_CHARS, DESCRIPTION_MIN_CHARS, pageDescriptionLength, pageTitleLength, TITLE_MAX_CHARS } from "@/lib/site";
import { EXPLAINER_DESCRIPTION, EXPLAINER_TITLE, WARNINGS_DESCRIPTION, WARNINGS_TITLE } from "@/lib/warnings/copy";
import { warningsAtom } from "@/lib/warnings/feed";
import { marginYear, recentMargin } from "@/lib/warnings/model";
import { noticeFromRow } from "@/lib/warnings/parse";
import { buildWarningsView, windowLabel } from "@/lib/warnings/present";
import { readFixtureArchive, warningsLoad } from "@/lib/warnings/reader";

const NOW = new Date("2026-12-15T23:30:00.000Z");

const EMN = `From : Power System Manager – NESO Electricity Control Centre

ELECTRICITY MARGIN NOTICE

An ELECTRICITY MARGIN NOTICE has been issued to encourage market actions to increase System Margins.
For the period:
from 19:00 hrs to 22:00 hrs on Wednesday   24/06/2026

There is a reduced system margin. System margin shortfall 1900 MW

The current contingency requirement is 700 MW.

1300 MW of generation is excluded from the available system margin due to system constraints.

**************
Information Note:-
It does not signal that blackouts are imminent.
`;

describe("system warnings", () => {
  it("keeps titles and descriptions inside the search limits", () => {
    expect(pageTitleLength(WARNINGS_TITLE)).toBeLessThanOrEqual(TITLE_MAX_CHARS);
    expect(pageTitleLength(EXPLAINER_TITLE)).toBeLessThanOrEqual(60);
    expect(EXPLAINER_TITLE).toBe("Grid margin notices explained: is GB at risk? | Grid");
    expect(pageDescriptionLength(WARNINGS_DESCRIPTION)).toBeGreaterThanOrEqual(DESCRIPTION_MIN_CHARS);
    expect(pageDescriptionLength(WARNINGS_DESCRIPTION)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
    expect(pageDescriptionLength(EXPLAINER_DESCRIPTION)).toBeGreaterThanOrEqual(DESCRIPTION_MIN_CHARS);
    expect(pageDescriptionLength(EXPLAINER_DESCRIPTION)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
  });

  it("parses a margin notice and drops the information-note boilerplate", () => {
    const notice = noticeFromRow({
      warningType: "ELECTRICITY MARGIN NOTICE",
      publishTime: "2026-06-23T21:04:00Z",
      warningText: EMN,
    });
    expect(notice).toMatchObject({
      kind: "electricity_margin_notice",
      cancellation: false,
      period_date: "2026-06-24",
      period_from: "19:00",
      period_to: "22:00",
      shortfall_mw: 1900,
      contingency_mw: 700,
      constraint_excluded_mw: 1300,
    });
    expect(notice?.text).not.toMatch(/Information Note/i);
    expect(notice?.period_start).toBe("2026-06-24T18:00:00.000Z");
    expect(notice?.period_end).toBe("2026-06-24T21:00:00.000Z");
  });

  it("matches the 2026 backfill: 37 notices on 13 days, 17 in the last 30 days", () => {
    const archive = readFixtureArchive();
    const year = marginYear(archive.notices, 2026);
    const recent = recentMargin(archive.notices, NOW, 30);
    const earlier = marginYear(archive.notices, 2025);
    expect(year.notices).toBe(37);
    expect(year.days).toBe(13);
    expect(year.cancellations).toBe(16);
    expect(year.firstDate).toBe("2026-06-24");
    expect(year.peakExcludedMw).toBe(6900);
    expect(year.peakExcludedDate).toBe("2026-11-24");
    expect(year.byDay.reduce((sum, day) => sum + day.notices, 0)).toBe(37);
    expect(recent.notices).toBe(17);
    expect(recent.days).toBe(6);
    expect(recent.byDay.map((day) => day.date)).toEqual([
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-12-07",
      "2026-12-08",
    ]);
    expect(earlier.notices).toBe(3);
    expect(earlier.days).toBe(1);
    expect(earlier.firstDate).toBe("2025-01-08");

    const view = buildWarningsView(archive, NOW);
    expect(view.status).toBe("No active grid warnings.");
    expect(view.timeline).toHaveLength(archive.notices.length);
    const html = renderToStaticMarkup(<WarningsBoard view={view} />);
    const cells = [...html.matchAll(/data-notice-count="(\d+)"/g)].map((match) => Number(match[1]));
    expect(cells.reduce((sum, count) => sum + count, 0)).toBe(37);
    expect(cells).toHaveLength(13);
    expect(html).toContain("6,900 MW");
    expect(html).toContain('data-warnings-count="year"');
    expect(html).toContain(">37<");
    expect(html).toContain(">17<");
    expect(html).toContain("No active grid warnings.");
    expect(html).toContain('href="/system/constraints"');
    expect(html).toContain('href="/system/balancing"');
    expect(html).toContain('href="/today"');
    expect(html).toContain('href="/power-cuts"');
    expect(html).not.toMatch(/\b(live|real-time|right now|UK)\b/i);
    expect(html).not.toMatch(/misled/i);
  });

  it("counts a January window that only contains December notices", () => {
    const recent = recentMargin(readFixtureArchive().notices, new Date("2027-01-01T12:00:00.000Z"));
    expect(recent.notices).toBe(7);
    expect(recent.days).toBe(2);
    expect(recent.byDay.map((day) => day.date)).toEqual(["2026-12-07", "2026-12-08"]);
  });

  it("names both dates when a notice crosses midnight", () => {
    const archive = readFixtureArchive();
    const notice = archive.notices.find((row) => row.id === "497d1ef888dc22ea");
    expect(notice).toBeTruthy();
    expect(windowLabel(notice!)).toBe("23:00 on 24 Oct 2026 – 05:00 on 26 Oct 2026");
    expect(warningsAtom(archive)).toContain("23:00 on 24 Oct 2026 – 05:00 on 26 Oct 2026");
  });

  it("does not treat a failed production archive read as an all-clear", () => {
    const fixture = readFixtureArchive();
    expect(warningsLoad(false, null, true).status).toBe("ready");
    expect(warningsLoad(true, null, false)).toEqual({ status: "unavailable" });
    expect(warningsLoad(true, fixture, true)).toEqual({ status: "unavailable" });
    expect(warningsLoad(true, fixture, false)).toEqual({ status: "ready", archive: fixture });
  });

  it("adds no Tinybird call on the cron or the pages", () => {
    const files = [
      "src/app/api/cron-warnings/route.ts",
      "src/app/system/warnings/page.tsx",
      "src/app/explained/grid-margin-notices/page.tsx",
      "src/app/today/page.tsx",
      "src/app/page.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toContain("queryPipe");
      expect(source).not.toContain("tinybird");
    }
    const home = readFileSync(resolve(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(home).toContain('export const dynamic = "force-static"');
    expect(home).toContain("export const revalidate = 300");
    expect(home).not.toContain("warnings");
  });
});
