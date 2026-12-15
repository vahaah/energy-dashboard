import { loadProjectCatalogue } from "@/lib/projects/load";
import { listedRegion, loadProjectSites } from "@/lib/projects/sites";
import {
  PROJECT_LIST_DEFAULT,
  projectCounts,
  projectFacets,
  queryProjectRows,
  type CountRow,
  type ProjectListPage,
} from "@/lib/projects/list";
import { buildProjectsDocument, projectIndexRow, type ProjectsDocument } from "@/lib/projects/page-model";

export type ProjectsPageData = {
  document: Omit<ProjectsDocument, "rows">;
  counts: { stage: CountRow[]; technology: CountRow[]; nation: CountRow[] };
  facets: { stages: string[]; technologies: string[]; nations: string[]; regions: string[] };
  list: ProjectListPage;
};

function indexRows() {
  const catalogue = loadProjectCatalogue();
  const sites = loadProjectSites();
  return catalogue.projects.map((project) => projectIndexRow(project, listedRegion(project, sites.byId.get(project.project_id))));
}

/** Summary, facet lists, and the first page. The register itself stays on the server. */
export function loadProjectsPageData(): ProjectsPageData {
  const rows = indexRows();
  const document = buildProjectsDocument(loadProjectCatalogue().projects);
  return {
    document: {
      operating: document.operating,
      connection: document.connection,
      storage: document.storage,
      shares: document.shares,
      proposedExcluded: document.proposedExcluded,
    },
    counts: projectCounts(rows),
    facets: projectFacets(rows),
    list: queryProjectRows(rows, PROJECT_LIST_DEFAULT),
  };
}
