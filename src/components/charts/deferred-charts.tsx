"use client";

import dynamic from "next/dynamic";
import { LazyMount } from "@/components/lazy-mount";
import { CHART_HEIGHT_HERO } from "@/lib/chart-theme";
import type { ComponentProps } from "react";

const ChartFallback = () => <div className={`${CHART_HEIGHT_HERO} w-full`} aria-hidden="true" />;

const DemandBalanceChartInner = dynamic(
  () => import("@/components/charts/demand-balance-chart").then((mod) => mod.DemandBalanceChart),
  { loading: ChartFallback }
);
const ElectricityPriceChartInner = dynamic(
  () => import("@/components/charts/price-chart").then((mod) => mod.ElectricityPriceChart),
  { loading: ChartFallback }
);
const GenerationStackChartInner = dynamic(
  () => import("@/components/charts/generation-stack-chart").then((mod) => mod.GenerationStackChart),
  { loading: ChartFallback }
);
const CommodityChartInner = dynamic(
  () => import("@/components/charts/commodity-chart").then((mod) => mod.CommodityChart),
  { loading: ChartFallback }
);
const InterconnectorFlowsChartInner = dynamic(
  () => import("@/components/charts/interconnector-flows-chart").then((mod) => mod.InterconnectorFlowsChart),
  { loading: ChartFallback }
);
const CarbonIntensityChartInner = dynamic(
  () => import("@/components/charts/carbon-intensity-chart").then((mod) => mod.CarbonIntensityChart),
  { loading: ChartFallback }
);

export function DemandBalanceChart(props: ComponentProps<typeof DemandBalanceChartInner>) {
  return <DemandBalanceChartInner {...props} />;
}

export function ElectricityPriceChart(props: ComponentProps<typeof ElectricityPriceChartInner>) {
  return (
    <LazyMount className={CHART_HEIGHT_HERO}>
      <ElectricityPriceChartInner {...props} />
    </LazyMount>
  );
}

export function GenerationStackChart(props: ComponentProps<typeof GenerationStackChartInner>) {
  return (
    <LazyMount className={CHART_HEIGHT_HERO}>
      <GenerationStackChartInner {...props} />
    </LazyMount>
  );
}

export function CommodityChart(props: ComponentProps<typeof CommodityChartInner>) {
  return (
    <LazyMount className="min-h-[248px] sm:min-h-[328px]">
      <CommodityChartInner {...props} />
    </LazyMount>
  );
}

export function InterconnectorFlowsChart(props: ComponentProps<typeof InterconnectorFlowsChartInner>) {
  return (
    <LazyMount className={CHART_HEIGHT_HERO}>
      <InterconnectorFlowsChartInner {...props} />
    </LazyMount>
  );
}

export function CarbonIntensityChart(props: ComponentProps<typeof CarbonIntensityChartInner>) {
  return (
    <LazyMount className="min-h-[240px] sm:min-h-[320px]">
      <CarbonIntensityChartInner {...props} />
    </LazyMount>
  );
}
