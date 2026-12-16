"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltipCard, ChartTooltipRow } from "@/components/charts/chart-tooltip";
import { ResponsiveChartFrame } from "@/components/charts/responsive-chart-frame";
import {
  chartAnimation,
  chartAxisLine,
  chartAxisTick,
  chartGrid,
  chartLine,
  CHART_HEIGHT_HERO,
} from "@/lib/chart-theme";
import type { HistoryBar, HistoryRatePoint } from "@/lib/price-cap-history";

type GuaranteeBarProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: HistoryBar;
};

function yearOf(label: string): string {
  const match = /(\d{4})$/.exec(label);
  return match?.[1] ?? label;
}

function GuaranteeBar({ x = 0, y = 0, width = 0, height = 0, payload }: GuaranteeBarProps) {
  if (width <= 0 || height <= 0) {
    return null;
  }
  const effect =
    payload?.guarantee && payload.level > 0
      ? y + height - (payload.inEffect / payload.level) * height
      : null;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill="var(--gray-1000)" rx={1} />
      {effect == null ? null : (
        <line x1={x} x2={x + width} y1={effect} y2={effect} stroke="var(--chart-gas)" strokeWidth={2} />
      )}
    </g>
  );
}

function BillTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HistoryBar }>;
}) {
  const bar = payload?.[0]?.payload;
  if (!active || !bar) {
    return null;
  }
  return (
    <ChartTooltipCard time={bar.label}>
      <ChartTooltipRow color="var(--gray-1000)" label="Cap set" value={`£${bar.level.toLocaleString("en-GB")}`} />
      {bar.guarantee ? (
        <ChartTooltipRow
          color="var(--chart-gas)"
          label="In effect"
          value={`£${bar.inEffect.toLocaleString("en-GB")}`}
        />
      ) : null}
    </ChartTooltipCard>
  );
}

function RateTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HistoryRatePoint }>;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }
  return (
    <ChartTooltipCard time={point.label}>
      <ChartTooltipRow
        color="var(--chart-wind)"
        label="Electricity"
        value={point.electricity == null ? "—" : `${point.electricity.toFixed(2)} p/kWh`}
      />
      <ChartTooltipRow
        color="var(--chart-gas)"
        label="Gas"
        value={point.gas == null ? "—" : `${point.gas.toFixed(2)} p/kWh`}
      />
    </ChartTooltipCard>
  );
}

export function PriceCapHistoryCharts({
  bills,
  rates,
}: {
  bills: readonly HistoryBar[];
  rates: readonly HistoryRatePoint[];
}) {
  const billData = bills.map((bar) => ({ ...bar }));
  const rateData = rates.map((point) => ({ ...point }));
  const yearTicks = new Set<number>();
  let previousYear = "";
  for (let index = 0; index < billData.length; index += 1) {
    const year = yearOf(billData[index]?.label ?? "");
    if (year !== previousYear) {
      yearTicks.add(index);
      previousYear = year;
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <figure>
        <figcaption className="text-heading-16 text-gray-1000">Typical dual-fuel bill, £ a year</figcaption>
        <p className="mt-1 max-w-3xl text-copy-14 text-gray-900">
          Each bar is the cap Ofgem set for a typical dual-fuel Direct Debit household. The mark on an
          Energy Price Guarantee period is the £2,500 bill that was in effect. The two figures are not added.
          Consumption values changed, so the pounds are not one continuous series.
        </p>
        <ResponsiveChartFrame className={`mt-3 ${CHART_HEIGHT_HERO}`} summary="Typical dual-fuel price cap by period">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={billData} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
              <CartesianGrid {...chartGrid} />
              <XAxis
                dataKey="label"
                {...chartAxisLine}
                tick={chartAxisTick}
                interval={0}
                tickFormatter={(label: string, index: number) => (yearTicks.has(index) ? yearOf(label) : "")}
              />
              <YAxis
                {...chartAxisLine}
                tick={chartAxisTick}
                width={48}
                tickFormatter={(value: number) => `£${value}`}
              />
              <Tooltip content={<BillTooltip />} {...chartAnimation} />
              <Bar dataKey="level" fill="var(--gray-1000)" isAnimationActive={false} shape={GuaranteeBar} />
            </ComposedChart>
          </ResponsiveContainer>
        </ResponsiveChartFrame>
      </figure>
      <figure>
        <figcaption className="text-heading-16 text-gray-1000">Unit rates, pence per kWh</figcaption>
        <p className="mt-1 max-w-3xl text-copy-14 text-gray-900">
          GB average Direct Debit unit rates. A gap means that average is not in the sources this page cites.
          It is not zero. Standing charges are in the table.
        </p>
        <ResponsiveChartFrame
          className={`mt-3 ${CHART_HEIGHT_HERO}`}
          summary="Electricity and gas unit rates where published"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rateData} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
              <CartesianGrid {...chartGrid} />
              <XAxis
                dataKey="label"
                {...chartAxisLine}
                tick={chartAxisTick}
                interval={3}
                tickFormatter={(label: string) => yearOf(label)}
              />
              <YAxis
                {...chartAxisLine}
                tick={chartAxisTick}
                width={36}
                tickFormatter={(value: number) => String(value)}
              />
              <Tooltip content={<RateTooltip />} {...chartAnimation} />
              <Line dataKey="electricity" name="Electricity" stroke="var(--chart-wind)" {...chartLine} connectNulls={false} />
              <Line dataKey="gas" name="Gas" stroke="var(--chart-gas)" {...chartLine} connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ResponsiveChartFrame>
      </figure>
    </div>
  );
}
