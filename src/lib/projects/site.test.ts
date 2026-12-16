import { describe, expect, it } from "vitest";
import { matchPipelineBatteries, projectSiteCore } from "@/lib/projects/battery-match";
import { buildProjectDetail } from "@/lib/projects/detail";
import { parseRepdPlaces } from "@/lib/projects/repd-place";
import type { EnergyProject } from "@/lib/projects/schema";
import { buildProjectSites, type ProjectSiteCatalogue } from "@/lib/projects/sites";
import { DISPLAY_STAGE_RULE } from "@/lib/projects/copy";
import { projectPath } from "@/lib/projects/href";
import { loadProjectCatalogue } from "@/lib/projects/load";
import { projectSeoTitle } from "@/lib/seo/project-meta";

const RELEASE = "desnz-repd:repd-quarterly:2026-08-03T09:00:03.000Z";

function project(patch: Partial<EnergyProject> & Pick<EnergyProject, "project_id" | "name" | "members">): EnergyProject {
  return {
    technology: "battery",
    country: "England",
    region: "South East",
    planning_status: "application_submitted",
    planning_decision_date: null,
    planning_source_id: patch.members[0]?.source_id ?? "desnz-repd",
    planning_release_id: RELEASE,
    construction_status: "unknown",
    construction_evidence_date: null,
    construction_source_id: patch.members[0]?.source_id ?? "desnz-repd",
    construction_release_id: RELEASE,
    connection_stage: "unknown",
    connection_gate: "unknown",
    agreement_status: "unknown",
    expected_energisation: null,
    connection_source_id: null,
    connection_release_id: null,
    operational_status: "proposed",
    commissioning_date: null,
    closure_date: null,
    operational_source_id: patch.members[0]?.source_id ?? "desnz-repd",
    operational_release_id: RELEASE,
    power_mw: 50,
    connection_capacity_mw: null,
    storage_energy_mwh: null,
    display_stage: "in_planning",
    display_stage_rule: DISPLAY_STAGE_RULE,
    ...patch,
  };
}

const CSV = [
  "Ref ID,County,Region,Country,X-coordinate,Y-coordinate,Planning Authority,Planning Application Submitted,Appeal Granted,Planning Permission  Granted,Secretary of State - Granted,Under Construction,Operational,Record Last Updated (dd/mm/yyyy)",
  "10,Kent,South East,England,560000,165000,Kent County Council,01/02/2020,,03/04/2021,,,05/06/2024,11/07/2026",
  "11,Not Available,Scotland,Scotland,0,0,N/A,,,,,,,,",
].join("\n");

describe("REPD places", () => {
  it("keeps county, authority, a converted grid reference and milestone dates", () => {
    const places = parseRepdPlaces(CSV);
    const kent = places.get("10");
    expect(kent?.county).toBe("Kent");
    expect(kent?.localPlanningAuthority).toBe("Kent County Council");
    expect(kent?.applicationSubmitted).toBe("2020-02-01");
    expect(kent?.permissionGranted).toBe("2021-04-03");
    expect(kent?.operationalOn).toBe("2024-06-05");
    expect(kent?.recordUpdated).toBe("2026-07-11");
    expect(kent?.latitude).toBeGreaterThan(51);
    expect(kent?.longitude).toBeGreaterThan(0);
    expect(places.get("11")?.county).toBeNull();
    expect(places.get("11")?.latitude).toBeNull();
  });
});

describe("TEC battery matching", () => {
  it("matches a unique name and refuses a shared name, a capacity clash and an unsafe prefix", () => {
    const projects = [
      project({
        project_id: "epj_0000000000000001",
        name: "Dolphingstone Farm BESS",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 63,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-1" }],
      }),
      project({
        project_id: "epj_0000000000000002",
        name: "Dolphingstone Farm - Battery Energy Storage System",
        power_mw: 63,
        region: "Scotland",
        country: "Scotland",
        members: [{ source_id: "desnz-repd", external_ref: "100" }],
      }),
      project({
        project_id: "epj_0000000000000003",
        name: "Springfield Solar and Battery",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 166.61,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-2" }],
      }),
      project({
        project_id: "epj_0000000000000004",
        name: "Springfield - Solar Farm & Battery Energy Storage",
        power_mw: 80,
        members: [{ source_id: "desnz-repd", external_ref: "101" }],
      }),
      project({
        project_id: "epj_0000000000000005",
        name: "Bulls Lodge Farm 2",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 350,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-3" }],
      }),
      project({
        project_id: "epj_0000000000000006",
        name: "Lodge Farm - Solar Farm & Battery Storage",
        power_mw: null,
        members: [{ source_id: "desnz-repd", external_ref: "102" }],
      }),
      project({
        project_id: "epj_0000000000000007",
        name: "Dog Trap Lane",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 47.5,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-4" }],
      }),
      project({
        project_id: "epj_0000000000000008",
        name: "Dog Trap Lane, Minety - Battery Energy Storage Systems",
        power_mw: 47.5,
        members: [{ source_id: "desnz-repd", external_ref: "103" }],
      }),
      project({
        project_id: "epj_0000000000000009",
        name: "Glenvernoch",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 95.8,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-5" }],
      }),
      project({
        project_id: "epj_000000000000000c",
        name: "Glenvernoch Wind Farm",
        power_mw: null,
        members: [{ source_id: "desnz-repd", external_ref: "104" }],
      }),
      project({
        project_id: "epj_000000000000000d",
        name: "Kilmarnock South Battery Storage",
        region: null,
        country: null,
        power_mw: null,
        connection_capacity_mw: 500,
        members: [{ source_id: "neso-open-data", external_ref: "TEC-6" }],
      }),
      project({
        project_id: "epj_000000000000000e",
        name: "Kilmarnock Battery Energy Storage System",
        power_mw: 500,
        members: [{ source_id: "desnz-repd", external_ref: "105" }],
      }),
    ];
    expect(projectSiteCore("Dolphingstone Farm BESS")).toBe("dolphingstone");
    expect(projectSiteCore("Bulls Lodge Farm 2")).toBe("bulls lodge 2");
    const matches = matchPipelineBatteries(projects);
    expect(matches.map((match) => match.tecProjectId).sort()).toEqual(["epj_0000000000000001", "epj_0000000000000007"]);
    expect(matches.find((match) => match.tecProjectId === "epj_0000000000000001")?.method).toBe("unique_name");
    expect(matches.find((match) => match.tecProjectId === "epj_0000000000000007")?.method).toBe("unique_prefix");
  });

  it("leaves a prefix unresolved when two TEC names fit one REPD record", () => {
    const repd = project({
      project_id: "epj_00000000000000aa",
      name: "Meadowbrook Road Minety Battery",
      power_mw: 50,
      members: [{ source_id: "desnz-repd", external_ref: "200" }],
    });
    const meadowbrook = project({
      project_id: "epj_00000000000000a1",
      name: "Meadowbrook BESS",
      region: null,
      country: null,
      power_mw: null,
      connection_capacity_mw: 50,
      members: [{ source_id: "neso-open-data", external_ref: "T1" }],
    });
    const meadowbrookRoad = project({
      project_id: "epj_00000000000000a2",
      name: "Meadowbrook Road BESS",
      region: null,
      country: null,
      power_mw: null,
      connection_capacity_mw: 50,
      members: [{ source_id: "neso-open-data", external_ref: "T2" }],
    });
    expect(matchPipelineBatteries([meadowbrook, meadowbrookRoad, repd])).toEqual([]);
    expect(matchPipelineBatteries([meadowbrookRoad, meadowbrook, repd])).toEqual([]);
  });
});

describe("project detail", () => {
  it("writes a summary from the published facts and does not invent a place", () => {
    const repd = project({
      project_id: "epj_000000000000000a",
      name: "Perham Down Solar",
      technology: "solar_pv",
      power_mw: 12.5,
      members: [{ source_id: "desnz-repd", external_ref: "10" }],
    });
    const tec = project({
      project_id: "epj_000000000000000b",
      name: "Unlocated Battery",
      region: null,
      country: null,
      power_mw: null,
      connection_capacity_mw: 40,
      members: [{ source_id: "neso-open-data", external_ref: "TEC-9" }],
    });
    const places = parseRepdPlaces(CSV);
    const { sites } = buildProjectSites([repd, tec], places);
    const catalogue: ProjectSiteCatalogue = {
      sites,
      byId: new Map(sites.map((site) => [site.project_id, site])),
      tecByRepdRef: new Map(),
      manifest: {
        catalogue_schema_version: 1,
        source_release_id: RELEASE,
        download_url: "https://assets.publishing.service.gov.uk/media/6a6cbdc00c36759b5ccaa305/REPD_Publication_Q2_2026.csv",
        extract_sha256: "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        bytes: 1,
        projects: sites.length,
        with_county: 1,
        with_coordinates: 1,
        with_milestone: 1,
        pipeline_batteries: 1,
        pipeline_batteries_matched: 0,
      },
    };
    const detail = buildProjectDetail({
      project: repd,
      events: [],
      site: catalogue.byId.get(repd.project_id),
      projects: [repd, tec],
      sites: catalogue,
    });
    expect(detail.summary).toContain("Perham Down Solar");
    expect(detail.summary).toContain("Kent");
    expect(detail.summary).toContain("12.5 MW");
    expect(detail.summary).toContain("3 Apr 2021");
    expect(detail.county).toBe("Kent");
    expect(detail.authority).toBe("Kent County Council");
    expect(detail.milestones.map((row) => row.label)).toEqual([
      "Application submitted",
      "Permission granted",
      "Operational",
    ]);
    expect(detail.faqs.find((faq) => faq.question === "Where is Perham Down Solar?")?.answer).toContain("Kent");
    expect(detail.faqs.find((faq) => faq.question === "When was planning permission granted for Perham Down Solar?")?.answer).toContain(
      "3 Apr 2021",
    );
    expect(detail.licence).toContain("Open Government Licence v3.0");
    expect(detail.summary).not.toMatch(/about|approximately|roughly/i);
    const bare = buildProjectDetail({
      project: tec,
      events: [],
      site: catalogue.byId.get(tec.project_id),
      projects: [repd, tec],
      sites: catalogue,
    });
    expect(bare.county).toBeNull();
    expect(bare.latitude).toBeNull();
    expect(bare.summary).toContain("does not publish a county");
    expect(bare.next.some((link) => link.href === "/projects")).toBe(true);
  });
});

describe("published project titles", () => {
  it("keeps the title and path set for Perham Down", () => {
    const project = loadProjectCatalogue().byId.get("epj_000824bd5aa1f616");
    expect(project).toBeTruthy();
    expect(projectSeoTitle(project!)).toBe("Perham Down - Meadow Solar Farm & Battery Storage: consented | Grid");
    expect(projectPath(project!.project_id, project!.name)).toBe(
      "/projects/epj_000824bd5aa1f616/perham-down-meadow-solar-farm-and-battery-storage",
    );
  });
});
