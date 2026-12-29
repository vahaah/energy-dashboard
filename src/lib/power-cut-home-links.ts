/** Static homepage and today links. Keep this file free of the power-cuts reader. */
export const POWER_CUTS_HOME_PATH = "/power-cuts";
export const POWER_CUTS_RELIABILITY_PATH = "/power-cuts/reliability";

export const POWER_CUTS_HOME_SUMMARY =
  "Check reported power cuts by postcode or area. If your power is off, call 105.";

export const POWER_CUTS_OPERATOR_LINKS = [
  { href: "/power-cuts/uk-power-networks", label: "UK Power Networks" },
  { href: "/power-cuts/national-grid-electricity-distribution", label: "National Grid Electricity Distribution" },
  { href: "/power-cuts/northern-powergrid", label: "Northern Powergrid" },
] as const;
