import { describe, expect, it } from "vitest";
import { loadProjectCatalogue } from "@/lib/projects/load";
import { projectRecordLastModified } from "@/lib/sitemap-freshness";

describe("sitemap freshness", () => {
  it("stamps each project from its own status, change or dataset snapshot", () => {
    const catalogue = loadProjectCatalogue();
    const now = new Date("2026-12-15T00:00:00.000Z");
    const dates = catalogue.projects.map((project) =>
      projectRecordLastModified(project, catalogue.changes.events, now)?.toISOString(),
    );
    expect(new Set(dates).size).toBeGreaterThan(1);
    const changedProject = catalogue.projects.find((project) => project.project_id === "epj_1bac040c96875a2b");
    expect(changedProject).toBeDefined();
    const changed = changedProject
      ? projectRecordLastModified(changedProject, catalogue.changes.events, now)
      : null;
    const changedIso = changed?.toISOString() ?? "";
    expect(changedIso >= "2026-10-15T13:35:58.791Z").toBe(true);
    expect((changed?.getTime() ?? 0) <= now.getTime()).toBe(true);
    expect(dates.includes("2026-10-13T13:58:33.755Z")).toBe(true);
    expect(dates.includes("2026-08-03T09:00:03.000Z")).toBe(true);
  });
});
