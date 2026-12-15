import type { HistoryBar, HistoryRatePoint } from "@/lib/price-cap-history";

export function PriceCapHistoryCharts({
  bills,
  rates,
}: {
  bills: readonly HistoryBar[];
  rates: readonly HistoryRatePoint[];
}) {
  return (
    <div className="flex flex-col gap-8">
      <figure>
        <figcaption className="text-heading-16 text-gray-1000">Typical dual-fuel bill, £ a year</figcaption>
        <p className="mt-1 max-w-3xl text-copy-14 text-gray-900">
          Each bar is the cap Ofgem set for a typical dual-fuel Direct Debit household. The mark on an
          Energy Price Guarantee period is the £2,500 bill that was in effect. The two figures are not added.
          Consumption values changed, so the pounds are not one continuous series.
        </p>
        <BillChart bills={bills} />
      </figure>
      <figure>
        <figcaption className="text-heading-16 text-gray-1000">Unit rates, pence per kWh</figcaption>
        <p className="mt-1 max-w-3xl text-copy-14 text-gray-900">
          GB average Direct Debit unit rates. A gap means that average is not in the sources this page cites.
          It is not zero. Standing charges are in the table.
        </p>
        <RateChart rates={rates} />
      </figure>
    </div>
  );
}

function BillChart({ bills }: { bills: readonly HistoryBar[] }) {
  const max = Math.max(...bills.map((bar) => bar.level), 1);
  const width = 800;
  const height = 220;
  const pad = 28;
  const slot = (width - pad) / bills.length;
  return (
    <svg viewBox={`0 0 ${width} ${height + 36}`} role="img" aria-label="Typical dual-fuel price cap by period" className="mt-3 h-auto w-full">
      {bills.map((bar, index) => {
        const barHeight = (bar.level / max) * height;
        const x = pad + index * slot + slot * 0.15;
        const barWidth = slot * 0.7;
        const y = height - barHeight;
        const effectY = height - (bar.inEffect / max) * height;
        return (
          <g key={bar.label}>
            <rect x={x} y={y} width={barWidth} height={barHeight} className="fill-gray-1000" rx="1">
              <title>{`${bar.label}: cap £${bar.level.toLocaleString("en-GB")}`}</title>
            </rect>
            {bar.guarantee ? (
              <line x1={x} x2={x + barWidth} y1={effectY} y2={effectY} className="stroke-chart-gas" strokeWidth="2" />
            ) : null}
          </g>
        );
      })}
      <text x="0" y={height + 24} className="fill-gray-900 text-[11px]">
        {bills[0]?.label}
      </text>
      <text x={width} y={height + 24} textAnchor="end" className="fill-gray-900 text-[11px]">
        {bills[bills.length - 1]?.label}
      </text>
    </svg>
  );
}

function RateChart({ rates }: { rates: readonly HistoryRatePoint[] }) {
  const values = rates.flatMap((point) => [point.electricity, point.gas].filter((value): value is number => value !== null));
  const max = Math.max(...values, 1);
  const width = 800;
  const height = 220;
  const pad = 28;
  const slot = (width - pad) / rates.length;
  const xAt = (index: number) => pad + index * slot + slot / 2;
  const yAt = (value: number) => height - (value / max) * height;
  return (
    <svg viewBox={`0 0 ${width} ${height + 28}`} role="img" aria-label="Electricity and gas unit rates where published" className="mt-3 h-auto w-full">
      {lineRuns(rates, "electricity", xAt, yAt).map((points) => (
        <polyline key={`e-${points}`} points={points} fill="none" className="stroke-chart-wind" strokeWidth="2" />
      ))}
      {lineRuns(rates, "gas", xAt, yAt).map((points) => (
        <polyline key={`g-${points}`} points={points} fill="none" className="stroke-chart-gas" strokeWidth="2" />
      ))}
      {rates.map((point, index) => (
        <g key={point.label}>
          {point.electricity !== null ? <circle cx={xAt(index)} cy={yAt(point.electricity)} r="3" className="fill-chart-wind" /> : null}
          {point.gas !== null ? <circle cx={xAt(index)} cy={yAt(point.gas)} r="3" className="fill-chart-gas" /> : null}
        </g>
      ))}
      <text x="0" y={height + 20} className="fill-gray-900 text-[11px]">
        Electricity
      </text>
      <text x="88" y={height + 20} className="fill-gray-900 text-[11px]">
        Gas
      </text>
    </svg>
  );
}

function lineRuns(
  rates: readonly HistoryRatePoint[],
  key: "electricity" | "gas",
  xAt: (index: number) => number,
  yAt: (value: number) => number,
): string[] {
  const runs: string[][] = [];
  let current: string[] = [];
  rates.forEach((point, index) => {
    const value = point[key];
    if (value === null) {
      if (current.length > 0) {
        runs.push(current);
        current = [];
      }
      return;
    }
    current.push(`${xAt(index)},${yAt(value)}`);
  });
  if (current.length > 0) {
    runs.push(current);
  }
  return runs.map((run) => run.join(" "));
}
