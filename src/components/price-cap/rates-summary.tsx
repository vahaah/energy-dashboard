import { Card } from "@/components/ui/card";
import { formatCapPounds, PRICE_CAP_VAT_NOTE, type PriceCapRatesView } from "@/lib/price-cap";

export function PriceCapRatesSummary({
  rates,
  statusLabel,
}: {
  rates: PriceCapRatesView;
  statusLabel: string;
}) {
  const january = rates.periods[1];
  return (
    <Card
      title="January 2027 price cap per kWh"
      footer={
        <p>
          Source: Ofgem. Direct Debit averages for Great Britain. {PRICE_CAP_VAT_NOTE}
        </p>
      }
    >
      <p className="text-copy-16 text-gray-1000">
        Typical dual-fuel Direct Debit, 1 January to 31 March 2027:{" "}
        <span className="tabular-nums">{formatCapPounds(rates.totalGbp)}</span> a year.{" "}
        {formatCapPounds(rates.changeGbp)} more than {formatCapPounds(rates.previousTotalGbp)} in
        October–December 2026. Ofgem calls this a {rates.ofgemRisePercent}% rise. {statusLabel}
      </p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-label-13 text-gray-900">Electricity</dt>
          <dd className="mt-1 text-copy-16 tabular-nums text-gray-1000">
            {january.electricity.unit}
            <span className="mt-1 block text-copy-14 text-gray-900">
              Standing charge {january.electricity.standing}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-label-13 text-gray-900">Gas</dt>
          <dd className="mt-1 text-copy-16 tabular-nums text-gray-1000">
            {january.gas.unit}
            <span className="mt-1 block text-copy-14 text-gray-900">
              Standing charge {january.gas.standing}
            </span>
          </dd>
        </div>
      </dl>
    </Card>
  );
}
