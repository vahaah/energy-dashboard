import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";
import { API_CDN_VARY, EDGE_CACHEABLE_API_PATHS } from "./src/lib/edge-cacheable-api";
import {
  PLAUSIBLE_EVENT_PATH,
  PLAUSIBLE_SCRIPT_PATH,
  PLAUSIBLE_UPSTREAM_EVENT,
  PLAUSIBLE_UPSTREAM_SCRIPT,
} from "./src/lib/plausible";
import { documentSecurityHeaders, EMBED_FRAME_PATHS } from "./src/lib/security-headers";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/map": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/assets": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/assets/[id]": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/assets/[id]/[slug]": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/sitemap.xml": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/sitemap/[id]": ["./data/catalogue/**/*", "./public/tiles/layers/dno/**/*"],
    "/projects": ["./data/catalogue/**/*"],
    "/projects/rows": ["./data/catalogue/**/*"],
    "/assets/rows": ["./data/catalogue/**/*"],
    "/pipeline": ["./data/catalogue/**/*"],
    "/pipeline/rows": ["./data/catalogue/**/*"],
    "/pipeline/opengraph-image": ["./data/catalogue/**/*"],
    "/pipeline/projects.csv": ["./data/catalogue/**/*"],
    "/projects/[id]": ["./data/catalogue/**/*"],
    "/projects/[id]/[slug]": ["./data/catalogue/**/*"],
    "/api/v1/projects": ["./data/catalogue/**/*"],
  },
  async headers() {
    return [
      ...EDGE_CACHEABLE_API_PATHS.map((source) => ({
        source,
        headers: [{ key: "Vary", value: API_CDN_VARY }],
      })),
      {
        source: "/",
        headers: documentSecurityHeaders({ dev: isDev }),
      },
      {
        source: "/:path*",
        headers: documentSecurityHeaders({ dev: isDev }),
      },
      ...EMBED_FRAME_PATHS.map((source) => ({
        source,
        headers: documentSecurityHeaders({ embed: true, dev: isDev }),
      })),
    ];
  },
  // First-party Plausible proxy. Script and event stay on this origin so
  // CSP script-src / connect-src 'self' covers them.
  async rewrites() {
    return [
      { source: PLAUSIBLE_SCRIPT_PATH, destination: PLAUSIBLE_UPSTREAM_SCRIPT },
      { source: PLAUSIBLE_EVENT_PATH, destination: PLAUSIBLE_UPSTREAM_EVENT },
    ];
  },
  async redirects() {
    return [
      {
        source: "/attributions",
        destination: "/data-sources",
        permanent: true,
      },
    ];
  },
};

export default withWorkflow(nextConfig);
