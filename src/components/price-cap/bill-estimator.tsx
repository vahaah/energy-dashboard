"use client";

import { useMemo, useState } from "react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { ChoiceRow } from "@/components/ui/choice-row";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Card } from "@/components/ui/card";
import {
  estimatePriceCapBill,
  formatCapPounds,
  PRICE_CAP_BILLING_DAYS,
  PRICE_CAP_ELECTRICITY_KWH,
  PRICE_CAP_GAS_KWH,
  type PriceCapBillFuel,
} from "@/lib/price-cap";
import type { PriceCapRegionId, PriceCapRegionRates } from "@/lib/price-cap-regions";

const FIELD =
  "h-11 min-h-11 w-full min-w-0 rounded-lg border border-gray-alpha-400 bg-background-100 px-3 text-copy-14 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

const FUEL_OPTIONS: Array<{ value: PriceCapBillFuel; label: string }> = [
  { value: "dual", label: "Dual fuel" },
  { value: "electricity", label: "Electricity" },
  { value: "gas", label: "Gas" },
];

function parseKwh(value: string): number {
  const parsed = Number(value.replaceAll(",", ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function monthlyLabel(gbp: number): string {
  return `£${gbp.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PriceCapBillEstimator({
  periodLabel,
  regions,
}: {
  periodLabel: string;
  regions: PriceCapRegionRates[];
}) {
  const [fuel, setFuel] = useState<PriceCapBillFuel>("dual");
  const [regionId, setRegionId] = useState<PriceCapRegionId>("gb-average");
  const [electricityKwh, setElectricityKwh] = useState(String(PRICE_CAP_ELECTRICITY_KWH));
  const [gasKwh, setGasKwh] = useState(String(PRICE_CAP_GAS_KWH));
  const region = regions.find((row) => row.id === regionId) ?? regions[0]!;
  const estimate = useMemo(
    () =>
      estimatePriceCapBill({
        electricity: region.electricity,
        gas: region.gas,
        electricityKwh: parseKwh(electricityKwh),
        gasKwh: parseKwh(gasKwh),
        fuel,
      }),
    [electricityKwh, fuel, gasKwh, region],
  );

  return (
    <Card
      title="Estimate a capped Direct Debit bill"
      footer={
        <p>
          Uses the published Direct Debit unit rates and standing charges for {periodLabel}. Each
          fuel is rounded to the nearest pound, then added. Standing charges use {PRICE_CAP_BILLING_DAYS}{" "}
          days. This is not a supplier quote.
        </p>
      }
    >
      <div className="flex flex-col gap-4">
        <ChoiceRow
          ariaLabel="Fuel"
          value={fuel}
          onChange={setFuel}
          options={FUEL_OPTIONS}
        />
        {regions.length > 1 ? (
          <ChoiceSelect
            label="Region"
            value={region.id}
            onValueChange={(value) => setRegionId(value as PriceCapRegionId)}
            options={regions.map((row) => ({ value: row.id, label: row.label }))}
          />
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {fuel !== "gas" ? (
            <Field name="electricity-kwh">
              <FieldLabel>Electricity use, kWh a year</FieldLabel>
              <Input
                className={FIELD}
                inputMode="decimal"
                value={electricityKwh}
                onValueChange={setElectricityKwh}
              />
            </Field>
          ) : null}
          {fuel !== "electricity" ? (
            <Field name="gas-kwh">
              <FieldLabel>Gas use, kWh a year</FieldLabel>
              <Input
                className={FIELD}
                inputMode="decimal"
                value={gasKwh}
                onValueChange={setGasKwh}
              />
            </Field>
          ) : null}
        </div>
        <p className="text-copy-16 text-gray-1000" data-price-cap-estimate>
          {fuel !== "gas" ? (
            <>
              Electricity {formatCapPounds(estimate.electricityGbp)}
              {fuel === "dual" ? " + " : ""}
            </>
          ) : null}
          {fuel !== "electricity" ? <>gas {formatCapPounds(estimate.gasGbp)}</> : null}
          {fuel === "dual" ? <> = {formatCapPounds(estimate.annualGbp)}</> : null} a year
          {fuel !== "dual" ? <> ({formatCapPounds(estimate.annualGbp)})</> : null}. About{" "}
          {monthlyLabel(estimate.monthlyGbp)} a month.
        </p>
        <p className="text-copy-14 text-gray-900">
          Default use is Ofgem&apos;s 2026 typical domestic consumption:{" "}
          {PRICE_CAP_ELECTRICITY_KWH.toLocaleString("en-GB")} kWh of electricity and{" "}
          {PRICE_CAP_GAS_KWH.toLocaleString("en-GB")} kWh of gas. {region.label}: electricity{" "}
          {region.electricity.unitPencePerKwh.toFixed(2)}p/kWh and{" "}
          {region.electricity.standingChargePencePerDay.toFixed(2)}p/day; gas{" "}
          {region.gas.unitPencePerKwh.toFixed(2)}p/kWh and {region.gas.standingChargePencePerDay.toFixed(2)}
          p/day.
        </p>
      </div>
    </Card>
  );
}
