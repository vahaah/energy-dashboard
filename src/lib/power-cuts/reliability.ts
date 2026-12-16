import type { OfgemCiCml } from "@/lib/power-cuts/ofgem";

export type ReliabilitySort = "name" | "ci" | "cml";

export type ReliabilityDirection = "asc" | "desc";

export function reliabilityRank(
  data: OfgemCiCml,
  sort: ReliabilitySort,
  direction: ReliabilityDirection,
): OfgemCiCml["rows"] {
  const factor = direction === "asc" ? 1 : -1;
  return data.rows.toSorted((a, b) => {
    switch (sort) {
      case "name":
        return a.name.localeCompare(b.name, "en-GB") * factor;
      case "ci":
        return (a.ci - b.ci) * factor;
      case "cml":
        return (a.cml - b.cml) * factor;
      default: {
        const exhaustive: never = sort;
        return exhaustive;
      }
    }
  });
}

export function reliabilityCsv(data: OfgemCiCml): string {
  const lines = ["label,name,ci,ci_target,cml,cml_target,year"];
  for (const row of reliabilityRank(data, "ci", "asc")) {
    lines.push(
      [row.label, csvCell(row.name), String(row.ci), String(row.ci_target), String(row.cml), String(row.cml_target), data.year].join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export const RELIABILITY_PATH = "/power-cuts/reliability";
export const RELIABILITY_EMBED_PATH = "/power-cuts/reliability/embed";
export const RELIABILITY_CSV_PATH = "/power-cuts/reliability.csv";
export const RELIABILITY_TITLE = "Power cut reliability by network | Grid";
export const RELIABILITY_DESCRIPTION =
  "Ofgem customer interruptions and customer minutes lost for each Great Britain electricity distribution network, 2024/25. A higher figure is worse.";
export const RELIABILITY_H1 = "Which network has the fewest power cuts?";
