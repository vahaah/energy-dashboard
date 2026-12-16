"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltipCard, ChartTooltipRow } from "@/components/charts/chart-tooltip";
import { ResponsiveChartFrame } from "@/components/charts/responsive-chart-frame";
import { chartAnimation, chartAxisLine, chartAxisTick } from "@/lib/chart-theme";
import type { OfgemCiCml } from "@/lib/power-cuts/ofgem";

type Row = OfgemCiCml["rows"][number];

function ReliabilityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Row }>;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) {
    return null;
  }
  return (
    <ChartTooltipCard time={row.name}>
      <ChartTooltipRow color="var(--chart-gas)" label="Interruptions" value={row.ci.toFixed(2)} />
      <ChartTooltipRow color="var(--gray-900)" label="CI target" value={row.ci_target.toFixed(2)} />
    </ChartTooltipCard>
  );
}

export function ReliabilityChart({ rows, year }: { rows: readonly Row[]; year: string }) {
  const data = rows.map((row) => ({ ...row }));
  const height = Math.max(rows.length, 1) * 32 + 8;

  return (
    <ResponsiveChartFrame
      className="mt-3 w-full"
      summary={`Customer interruptions by network, ${year}. Lower is fewer power cuts.`}
    >
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart layout="vertical" data={data} margin={{ top: 4, right: 48, bottom: 4, left: 4 }}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              width={188}
              interval={0}
              {...chartAxisLine}
              tick={chartAxisTick}
            />
            <Tooltip content={<ReliabilityTooltip />} {...chartAnimation} />
            <Bar dataKey="ci" fill="var(--chart-gas)" isAnimationActive={false} barSize={16} radius={[0, 2, 2, 0]}>
              <LabelList
                dataKey="ci"
                position="right"
                formatter={(label) => (typeof label === "number" ? label.toFixed(2) : "")}
                fill="var(--gray-900)"
                fontSize={12}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ResponsiveChartFrame>
  );
}
