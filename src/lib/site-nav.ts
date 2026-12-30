import { NI_OUTSIDE_GB, NI_PATH } from "@/lib/eirgrid/copy";
import { SYSTEM_NAV_ITEMS } from "@/lib/nav";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  dividerBefore?: string;
};

export type NavSection = {
  id: string;
  /** Full name in menus, breadcrumbs, the footer and the sub-nav. */
  label: string;
  /** Header button and menu group name. The long `label` is the heading under this trigger. */
  shortLabel: string;
  items: NavItem[];
};

export type SiteNavLink = {
  kind: "link";
  id: string;
  label: string;
  href: string;
};

export type SiteNavMenuItem = NavItem;

export type SiteNavMenu = {
  kind: "menu";
  id: string;
  /** Visible button label. */
  label: string;
  /** Accessible name of the open menu. The button keeps `label`. */
  menuLabel: string;
  items: SiteNavMenuItem[];
};

export type SiteNavEntry = SiteNavLink | SiteNavMenu;

export type BreadcrumbItem = {
  href?: string;
  label: string;
};

const LEGACY_GROUP = new Set(["System", "Explained", "Prices"]);

/**
 * Header sections. Shipped system routes that are not listed here are appended
 * to the first section. A page renders only when it is in SHIPPED_PAGE_ROUTES.
 * The word "live" is avoided: figures are half-hourly, not real-time.
 */
const PLACED_SECTIONS: readonly NavSection[] = [
  {
    id: "system",
    label: "Electricity and gas",
    shortLabel: "System",
    items: [
      { id: "today", label: "Today", href: "/today" },
      { id: "gas", label: "Gas", href: "/gas" },
      { id: "map", label: "Map", href: "/map" },
      { id: "balancing", label: "Balancing", href: "/system/balancing" },
      { id: "storage", label: "Storage", href: "/system/storage" },
      { id: "constraints", label: "Constraints", href: "/system/constraints" },
      { id: "northern-ireland", label: "Northern Ireland", href: NI_PATH, dividerBefore: NI_OUTSIDE_GB },
    ],
  },
  {
    id: "projects",
    label: "Projects and pipeline",
    shortLabel: "Projects",
    items: [
      { id: "projects", label: "Projects", href: "/projects" },
      { id: "pipeline", label: "Pipeline", href: "/pipeline" },
      { id: "assets", label: "Assets", href: "/assets" },
    ],
  },
  {
    id: "prices",
    label: "Prices and bills",
    shortLabel: "Prices",
    items: [
      { id: "gas-price", label: "Gas price", href: "/prices/gas" },
      { id: "price-cap", label: "Price cap", href: "/explained/price-cap" },
      { id: "price-cap-history", label: "Price cap history", href: "/explained/price-cap/history" },
    ],
  },
  {
    id: "reliability",
    label: "Reliability and warnings",
    shortLabel: "Reliability",
    items: [
      { id: "power-cuts", label: "Power cuts", href: "/power-cuts" },
      { id: "reliability", label: "Reliability", href: "/power-cuts/reliability" },
      { id: "warnings", label: "Warnings", href: "/system/warnings" },
      { id: "margin-notices", label: "Margin notices", href: "/explained/grid-margin-notices" },
    ],
  },
  {
    id: "explain",
    label: "Explainers",
    shortLabel: "Explain",
    items: [
      { id: "whole-energy", label: "Whole energy", href: "/system/whole-energy" },
      { id: "methodology", label: "Methodology", href: "/methodology" },
      { id: "records", label: "Records", href: "/records" },
    ],
  },
  {
    id: "data",
    label: "Data and tools",
    shortLabel: "Data",
    items: [
      { id: "directory", label: "Directory", href: "/directory" },
      { id: "identifiers", label: "Identifiers", href: "/directory/identifiers" },
      { id: "tools", label: "Tools", href: "/tools" },
      { id: "changes", label: "Changes", href: "/changes" },
      { id: "api", label: "API", href: "/api" },
      { id: "data-health", label: "Data health", href: "/data-health" },
      { id: "data-sources", label: "Data sources", href: "/data-sources" },
    ],
  },
];

function buildSections(): NavSection[] {
  const placed = new Set(PLACED_SECTIONS.flatMap((section) => section.items.map((item) => item.href)));
  const extra = SYSTEM_NAV_ITEMS.filter((item) => !placed.has(item.href)).map((item) => ({
    id: item.id,
    label: item.label,
    href: item.href,
    dividerBefore: item.dividerBefore,
  }));
  const [first, ...rest] = PLACED_SECTIONS;
  if (!first || extra.length === 0) {
    return PLACED_SECTIONS.map((section) => ({ ...section, items: section.items.map((item) => ({ ...item })) }));
  }
  return [
    { ...first, items: [...first.items.map((item) => ({ ...item })), ...extra] },
    ...rest.map((section) => ({ ...section, items: section.items.map((item) => ({ ...item })) })),
  ];
}

export const NAV_SECTIONS: readonly NavSection[] = buildSections();

function toMenu(section: NavSection): SiteNavMenu {
  return {
    kind: "menu",
    id: section.id,
    label: section.shortLabel,
    menuLabel: section.label,
    items: section.items.map((item) => ({ ...item })),
  };
}

/** Header menus, including routes whose pages are not shipped yet. */
export const SITE_NAV_CATALOG: SiteNavEntry[] = NAV_SECTIONS.map((section) => toMenu(section));

/** Static App Router pages. Keep this aligned with src/app star-slash page.tsx files. */
export const SHIPPED_PAGE_ROUTES = [
  "/",
  "/api",
  "/assets",
  "/data-health",
  "/data-sources",
  "/directory",
  "/directory/identifiers",
  "/tools",
  "/changes",
  "/explained/price-cap",
  "/explained/price-cap/history",
  "/explained/price-cap/history/embed",
  "/explained/grid-margin-notices",
  "/gas",
  "/map",
  "/system/constraints",
  "/system/warnings",
  "/system/balancing",
  "/power-cuts",
  "/power-cuts/uk-power-networks",
  "/power-cuts/national-grid-electricity-distribution",
  "/power-cuts/northern-powergrid",
  "/power-cuts/reliability",
  "/power-cuts/reliability/embed",
  "/system/whole-energy",
  "/methodology",
  "/prices/gas",
  "/privacy",
  "/records",
  "/system/storage",
  "/pipeline",
  "/projects",
  "/electricity/northern-ireland",
  "/terms",
  "/today",
] as const;

const SHIPPED = new Set<string>(SHIPPED_PAGE_ROUTES);

export function routeExists(href: string): boolean {
  return SHIPPED.has(href);
}

export function visibleSections(sections: readonly NavSection[] = NAV_SECTIONS): NavSection[] {
  const visible: NavSection[] = [];
  for (const section of sections) {
    const items = section.items.filter((item) => routeExists(item.href));
    if (items.length > 0) {
      visible.push({ ...section, items });
    }
  }
  return visible;
}

export function visibleNavItems(sections: readonly NavSection[] = NAV_SECTIONS): NavItem[] {
  return visibleSections(sections).flatMap((section) => section.items);
}

/** Flat footer list. Same hrefs as the header, in section order. */
export const SITE_NAV_LINKS: readonly { href: string; label: string }[] = visibleNavItems().map((item) => ({
  href: item.href,
  label: item.label,
}));

export function catalogHrefs(catalog: SiteNavEntry[] = SITE_NAV_CATALOG): string[] {
  const hrefs: string[] = [];
  for (const entry of catalog) {
    switch (entry.kind) {
      case "link":
        hrefs.push(entry.href);
        break;
      case "menu":
        for (const item of entry.items) {
          hrefs.push(item.href);
        }
        break;
      default: {
        const exhaustive: never = entry;
        return exhaustive;
      }
    }
  }
  return hrefs;
}

export function hiddenNavHrefs(catalog: SiteNavEntry[] = SITE_NAV_CATALOG): string[] {
  return catalogHrefs(catalog).filter((href) => !routeExists(href));
}

export function visibleHeaderNav(catalog: SiteNavEntry[] = SITE_NAV_CATALOG): SiteNavEntry[] {
  const visible: SiteNavEntry[] = [];
  for (const entry of catalog) {
    switch (entry.kind) {
      case "link":
        if (routeExists(entry.href)) {
          visible.push(entry);
        }
        break;
      case "menu": {
        const items = entry.items.filter((item) => routeExists(item.href));
        if (items.length > 0) {
          visible.push({ ...entry, items });
        }
        break;
      }
      default: {
        const exhaustive: never = entry;
        return exhaustive;
      }
    }
  }
  return visible;
}

export function visibleNavHrefs(catalog: SiteNavEntry[] = SITE_NAV_CATALOG): string[] {
  return catalogHrefs(visibleHeaderNav(catalog));
}

/** Longest nav href that contains the path, so a parent does not stay current on its child. */
export function matchingNavHref(pathname: string, hrefs: readonly string[]): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    if (href === "/") {
      continue;
    }
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      if (!best || href.length > best.length) {
        best = href;
      }
    }
  }
  return best;
}

export function isNavCurrent(href: string, pathname: string, hrefs?: readonly string[]): boolean {
  if (hrefs) {
    return matchingNavHref(pathname, hrefs) === href;
  }
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function sectionForPath(
  pathname: string,
  sections: readonly NavSection[] = visibleSections(),
): { section: NavSection; href: string } | null {
  const href = matchingNavHref(
    pathname,
    sections.flatMap((section) => section.items.map((item) => item.href)),
  );
  if (!href) {
    return null;
  }
  const section = sections.find((candidate) => candidate.items.some((item) => item.href === href));
  if (!section) {
    return null;
  }
  return { section, href };
}

export function hereLabel(pathname: string, fallback?: string): string | null {
  if (pathname === "/") {
    return null;
  }
  const found = sectionForPath(pathname);
  if (found) {
    return found.section.items.find((item) => item.href === found.href)?.label ?? null;
  }
  const trimmed = fallback?.trim();
  return trimmed ? trimmed : null;
}

function crumbSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Best path for a breadcrumb trail. Detail pages keep the parent href when the leaf is not a nav item. */
export function pathFromBreadcrumb(items: readonly BreadcrumbItem[]): string | null {
  if (items.length >= 2 && !items[0]?.href && items[0]?.label === "Prices" && items[1]?.label === "Gas") {
    return "/prices/gas";
  }
  const last = items[items.length - 1];
  if (last?.href) {
    return last.href;
  }
  const labelled = last?.label ? visibleNavItems().find((item) => item.label === last.label) : undefined;
  if (labelled) {
    return labelled.href;
  }
  const parent = [...items].reverse().find((item) => item.href);
  if (parent?.href && last?.label) {
    const slug = crumbSlug(last.label);
    const child = visibleNavItems().find(
      (item) => item.href.startsWith(`${parent.href}/`) && item.href.endsWith(`/${slug}`),
    );
    if (child) {
      return child.href;
    }
  }
  return parent?.href ?? null;
}

function withoutSiteRoot(items: readonly BreadcrumbItem[]): BreadcrumbItem[] {
  return items.filter((item) => item.label !== "Grid" && item.href !== "/" && item.href !== "https://grid.vahaah.com");
}

function stripLegacyGroup(items: readonly BreadcrumbItem[]): BreadcrumbItem[] {
  if (items.length > 1 && items[0] && !items[0].href && LEGACY_GROUP.has(items[0].label)) {
    return items.slice(1);
  }
  return [...items];
}

function hrefPath(href: string | undefined): string | null {
  if (!href) {
    return null;
  }
  try {
    return href.startsWith("http://") || href.startsWith("https://") ? new URL(href).pathname : href;
  } catch {
    return href;
  }
}

function isPathAncestor(parent: string, pathname: string): boolean {
  return pathname.startsWith(`${parent}/`);
}

/** Drop a later crumb that repeats an earlier URL, keeping the first label. */
export function dedupeBreadcrumbHrefs(items: readonly BreadcrumbItem[]): BreadcrumbItem[] {
  const seen = new Set<string>();
  const next: BreadcrumbItem[] = [];
  for (const item of items) {
    const path = hrefPath(item.href);
    if (path) {
      if (seen.has(path)) {
        continue;
      }
      seen.add(path);
    }
    next.push(item);
  }
  return next;
}

/** Section crumb on deep pages. The section landing keeps its own label. */
export function breadcrumbWithSection(pathname: string, items: readonly BreadcrumbItem[]): BreadcrumbItem[] {
  const rooted = withoutSiteRoot(items);
  const stripped = dedupeBreadcrumbHrefs(stripLegacyGroup(rooted));
  const found = sectionForPath(pathname);
  if (!found) {
    return stripped;
  }
  const landing = found.section.items[0];
  if (landing && pathname === landing.href) {
    if (stripped.length === 1 && stripped[0]?.label === "Gas" && pathname === "/prices/gas") {
      return [{ label: "Gas price" }];
    }
    return stripped;
  }
  const deep = stripped.length > 1 || pathname.split("/").filter(Boolean).length > 1;
  if (!deep || stripped[0]?.label === found.section.label) {
    return stripped;
  }
  const landingHref = landing?.href;
  if (!landingHref || !isPathAncestor(landingHref, pathname)) {
    return stripped;
  }
  if (stripped.some((item) => hrefPath(item.href) === landingHref)) {
    return stripped;
  }
  return dedupeBreadcrumbHrefs([{ href: landingHref, label: found.section.label }, ...stripped]);
}

/** The following page in section order, wrapping after the last one. */
export function continueTarget(pathname: string): { href: string; label: string } | null {
  const items = visibleNavItems();
  if (items.length < 2) {
    return null;
  }
  const current = matchingNavHref(
    pathname,
    items.map((item) => item.href),
  );
  const index = items.findIndex((item) => item.href === current);
  const next = items[(index + 1) % items.length];
  if (!next || next.href === current) {
    return null;
  }
  return { href: next.href, label: next.label };
}

export function isIndexablePath(path: string): boolean {
  if (path === "/llms.txt") {
    return true;
  }
  return routeExists(path === "" ? "/" : path);
}

const MENU_GUTTER = 8;
const MENU_GAP = 4;
const MENU_MIN_SIDE = 160;

export type OverlayMenuBox = {
  top: number | null;
  bottom: number | null;
  left: number;
  maxHeight: number;
};

/** Place a portalled menu in the larger side of the trigger, clipped to the viewport. */
export function overlayMenuBox(input: {
  trigger: { top: number; bottom: number; left: number };
  menuWidth: number;
  viewportWidth: number;
  viewportHeight: number;
}): OverlayMenuBox {
  const { trigger, menuWidth, viewportWidth, viewportHeight } = input;
  const below = viewportHeight - trigger.bottom - MENU_GAP - MENU_GUTTER;
  const above = trigger.top - MENU_GAP - MENU_GUTTER;
  const placeAbove = below < MENU_MIN_SIDE && above > below;
  const maxLeft = Math.max(MENU_GUTTER, viewportWidth - menuWidth - MENU_GUTTER);
  const left = Math.min(Math.max(MENU_GUTTER, trigger.left), maxLeft);
  if (placeAbove) {
    return {
      top: null,
      bottom: viewportHeight - trigger.top + MENU_GAP,
      left,
      maxHeight: Math.max(0, above),
    };
  }
  return {
    top: trigger.bottom + MENU_GAP,
    bottom: null,
    left,
    maxHeight: Math.max(0, below),
  };
}

/** Next or previous tab stop relative to the menu trigger, skipping the open menu. */
export function adjacentTabStop<T>(stops: readonly T[], trigger: T, backward: boolean): T | null {
  const index = stops.indexOf(trigger);
  if (index < 0) {
    return null;
  }
  return stops[backward ? index - 1 : index + 1] ?? null;
}

export type MenuKeyTarget = "button" | "item";

export type MenuMotion =
  | { type: "open"; index: number }
  | { type: "close"; restore: boolean }
  | { type: "move"; index: number }
  | { type: "none" };

export function menuKeyMotion(input: {
  key: string;
  open: boolean;
  index: number;
  length: number;
  target: MenuKeyTarget;
}): MenuMotion {
  const { key, open, index, length, target } = input;
  if (length <= 0) {
    return { type: "none" };
  }
  if (!open) {
    if (target !== "button") {
      return { type: "none" };
    }
    if (key === "ArrowDown" || key === "Enter" || key === " ") {
      return { type: "open", index: 0 };
    }
    if (key === "ArrowUp") {
      return { type: "open", index: length - 1 };
    }
    return { type: "none" };
  }
  switch (key) {
    case "ArrowDown":
      return { type: "move", index: (index + 1) % length };
    case "ArrowUp":
      return { type: "move", index: (index - 1 + length) % length };
    case "Home":
      return { type: "move", index: 0 };
    case "End":
      return { type: "move", index: length - 1 };
    case "Escape":
      return { type: "close", restore: true };
    case "Tab":
      return { type: "close", restore: false };
    default:
      return { type: "none" };
  }
}
