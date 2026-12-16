import { nearestProjects } from "@/lib/projects/detail";
import { renderProjectLocationMap } from "@/lib/projects/location-map";
import { loadProjectCatalogue } from "@/lib/projects/load";
import { loadProjectSites } from "@/lib/projects/sites";

export const dynamic = "force-static";
export const dynamicParams = true;
export const revalidate = 86_400;

export function generateStaticParams(): { id: string; slug: string; theme: string }[] {
  return [];
}

function repdIndex(
  projects: { project_id: string; members: { source_id: string; external_ref: string }[] }[],
): Map<string, string> {
  const index = new Map<string, string>();
  for (const project of projects) {
    for (const member of project.members) {
      if (member.source_id === "desnz-repd") {
        index.set(member.external_ref, project.project_id);
      }
    }
  }
  return index;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; theme: string }> },
): Promise<Response> {
  const { id, theme } = await context.params;
  if (theme !== "light" && theme !== "dark") {
    return new Response("Not found", { status: 404 });
  }
  const catalogue = loadProjectCatalogue();
  const project = catalogue.byId.get(id);
  const sites = loadProjectSites();
  const site = sites.byId.get(id);
  if (!project || site?.latitude == null || site.longitude == null) {
    return new Response("Not found", { status: 404 });
  }
  const png = renderProjectLocationMap({
    theme,
    latitude: site.latitude,
    longitude: site.longitude,
    technology: project.technology,
    nearby: nearestProjects(project, site, catalogue.projects, sites, repdIndex(catalogue.projects)),
  });
  return new Response(Buffer.from(png), {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400",
    },
  });
}
