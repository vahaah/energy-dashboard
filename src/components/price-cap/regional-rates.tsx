import { Card } from "@/components/ui/card";
import { TableScroll } from "@/components/ui/table-scroll";
import {
  PRICE_CAP_REGION_SOURCE,
  type PriceCapRegionalPeriod,
} from "@/lib/price-cap-regions";

function pence(value: number, unit: "kWh" | "day"): string {
  return `${value.toFixed(2)}p/${unit}`;
}

export function PriceCapRegionalRates({ period }: { period: PriceCapRegionalPeriod }) {
  return (
    <Card
      title={`Direct Debit rates by region, ${period.periodLabel}`}
      footer={
        <p>
          {PRICE_CAP_REGION_SOURCE.attribution} Source:{" "}
          <a
            href={PRICE_CAP_REGION_SOURCE.url}
            className="text-blue-700 underline-offset-2 hover:underline"
          >
            Ofgem, {PRICE_CAP_REGION_SOURCE.title}
          </a>
          . Single-rate electricity. Gas figures include 5% VAT. Electricity has no VAT from 1
          October 2026 to 30 June 2027.
        </p>
      }
    >
      <TableScroll>
        <table className="w-full min-w-[44rem] text-left text-copy-14">
          <caption className="sr-only">
            Ofgem Direct Debit unit rates and standing charges by region, {period.periodLabel}
          </caption>
          <thead className="text-label-13 text-gray-900">
            <tr>
              <th scope="col" className="pb-2 font-medium">
                Region
              </th>
              <th scope="col" className="pb-2 font-medium">
                Electricity
              </th>
              <th scope="col" className="pb-2 font-medium">
                Gas
              </th>
            </tr>
          </thead>
          <tbody>
            {period.regions.map((row) => (
              <tr key={row.id} className="border-t border-gray-alpha-200">
                <th scope="row" className="py-2 font-medium">
                  {row.label}
                </th>
                <td className="py-2 tabular-nums">
                  {pence(row.electricity.unitPencePerKwh, "kWh")},{" "}
                  {pence(row.electricity.standingChargePencePerDay, "day")}
                </td>
                <td className="py-2 tabular-nums">
                  {pence(row.gas.unitPencePerKwh, "kWh")}, {pence(row.gas.standingChargePencePerDay, "day")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </Card>
  );
}
