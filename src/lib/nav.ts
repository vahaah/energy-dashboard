import { NI_NAV_LABEL, NI_OUTSIDE_GB, NI_PATH } from "@/lib/eirgrid/copy";

export type SystemNavItem = {
  id: string;
  label: string;
  href: string;
  /** Label rendered above this item. Not a link. */
  dividerBefore?: string;
};

/**
 * System routes. The header sections in `site-nav.ts` place each shipped href.
 * An item added here and not placed in a section appears under Electricity and gas,
 * and only when its page is in SHIPPED_PAGE_ROUTES.
 */
export const SYSTEM_NAV_ITEMS: readonly SystemNavItem[] = [
  { id: "generation", label: "Generation", href: "/system/generation" },
  { id: "demand", label: "Demand", href: "/system/demand" },
  { id: "carbon", label: "Carbon", href: "/system/carbon" },
  { id: "transfers", label: "Transfers", href: "/system/transfers" },
  { id: "constraints", label: "Constraints", href: "/system/constraints" },
  { id: "warnings", label: "Warnings", href: "/system/warnings" },
  { id: "balancing", label: "Balancing", href: "/system/balancing" },
  { id: "power-cuts", label: "Power cuts", href: "/power-cuts" },
  { id: "storage", label: "Storage", href: "/system/storage" },
  { id: "whole-energy", label: "Whole energy", href: "/system/whole-energy" },
  { id: "projects", label: "Projects", href: "/projects" },
  { id: "pipeline", label: "Pipeline", href: "/pipeline" },
  { id: "northern-ireland", label: NI_NAV_LABEL, href: NI_PATH, dividerBefore: NI_OUTSIDE_GB },
];
