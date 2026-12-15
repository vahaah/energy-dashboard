"use client";

import { useState } from "react";
import type { OfgemCiCml } from "@/lib/power-cuts/ofgem";
import { reliabilityRank, type ReliabilityDirection, type ReliabilitySort } from "@/lib/power-cuts/reliability";
import { TableScroll } from "@/components/ui/table-scroll";

export function ReliabilityBoard({ data, embedded = false }: { data: OfgemCiCml; embedded?: boolean }) {
  const [sort, setSort] = useState<ReliabilitySort>("ci");
  const [direction, setDirection] = useState<ReliabilityDirection>("asc");
  const rows = reliabilityRank(data, sort, direction);
  const maxCi = Math.max(...data.rows.map((row) => Math.max(row.ci, row.ci_target)));

  function toggle(next: ReliabilitySort) {
    if (next === sort) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSort(next);
    setDirection(next === "name" ? "asc" : "asc");
  }

  return (
    <div className="flex flex-col gap-6">
      <figure>
        <figcaption className="text-heading-16 text-gray-1000">
          Customer interruptions, {data.year}
        </figcaption>
        <p className="mt-1 max-w-3xl text-copy-14 text-gray-900">
          Interruptions per 100 customers. Lower is fewer power cuts. The order matches the table.
        </p>
        <svg viewBox={`0 0 640 ${rows.length * 28 + 8}`} role="img" aria-label="Customer interruptions by network" className="mt-3 h-auto w-full">
          {rows.map((row, index) => {
            const width = maxCi <= 0 ? 0 : (row.ci / maxCi) * 420;
            const y = index * 28 + 4;
            return (
              <g key={row.label}>
                <text x="0" y={y + 14} className="fill-gray-1000 text-[12px]">
                  {row.name}
                </text>
                <rect x="210" y={y} width={width} height="16" className="fill-chart-gas" rx="2" />
                <text x={214 + width} y={y + 13} className="fill-gray-900 text-[12px]">
                  {row.ci.toFixed(2)}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>
      {embedded ? null : (
        <TableScroll>
          <table className="w-full min-w-[40rem] border-collapse text-left text-copy-14">
            <caption className="sr-only">
              Customer interruptions and customer minutes lost by distribution network, {data.year}. Lower is better.
            </caption>
            <thead>
              <tr className="text-label-13 text-gray-900">
                <th className="py-2 pr-3 font-medium">Rank</th>
                <SortHeader label="Network" column="name" sort={sort} direction={direction} onSort={toggle} />
                <SortHeader label="Interruptions" column="ci" sort={sort} direction={direction} onSort={toggle} />
                <th className="py-2 pr-3 font-medium">CI target</th>
                <SortHeader label="Minutes lost" column="cml" sort={sort} direction={direction} onSort={toggle} />
                <th className="py-2 font-medium">CML target</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.label} className="border-t border-gray-alpha-400">
                  <td className="py-3 pr-3 tabular-nums">{index + 1}</td>
                  <th scope="row" className="py-3 pr-3 text-left font-medium text-gray-1000">
                    {row.name}
                    <span className="mt-1 block text-label-12 font-normal text-gray-900">{row.label}</span>
                  </th>
                  <td className="py-3 pr-3 tabular-nums">{row.ci.toFixed(2)}</td>
                  <td className="py-3 pr-3 tabular-nums">{row.ci_target.toFixed(2)}</td>
                  <td className="py-3 pr-3 tabular-nums">{row.cml.toFixed(2)}</td>
                  <td className="py-3 tabular-nums">{row.cml_target.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </div>
  );
}

function SortHeader({
  label,
  column,
  sort,
  direction,
  onSort,
}: {
  label: string;
  column: ReliabilitySort;
  sort: ReliabilitySort;
  direction: ReliabilityDirection;
  onSort: (column: ReliabilitySort) => void;
}) {
  const active = sort === column;
  return (
    <th className="py-2 pr-3 font-medium" aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="inline-flex min-h-11 items-center sm:min-h-8" onClick={() => onSort(column)}>
        {label}
        {active ? (direction === "asc" ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );
}
