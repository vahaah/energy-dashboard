"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Input } from "@ui-sdk/react/input";
import { Absent } from "@/components/ui/absent";
import { Quantity } from "@/components/ui/quantity";
import { formatGrouped } from "@/lib/format/quantity";
import { trackPlausible } from "@/lib/plausible-events";
import { checkPowerCutsInArea, type AreaCheckResult } from "@/lib/power-cuts/check";
import { powerCutCheckProps, POWER_CUT_CHECK_EVENT } from "@/lib/power-cuts/check-event";
import { POWER_CUTS_CHECKER_PROMPT } from "@/lib/power-cuts/copy";
import { lookupArea } from "@/lib/power-cuts/lookup";
import type { PowerCutsSnapshot } from "@/lib/power-cuts/schema";

const FIELD =
  "h-11 min-h-11 w-full min-w-0 rounded-lg border border-gray-alpha-400 bg-background-100 px-3 text-copy-14 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";
const BUTTON =
  "inline-flex h-11 min-h-11 items-center justify-center rounded-lg bg-gray-1000 px-4 text-copy-14 text-background-100 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none disabled:opacity-40";
const LINK =
  "inline-flex min-h-11 items-center text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

function emergencyTel(emergency: string | undefined): { href: string; label: string } {
  if (emergency === "03457 643 643") {
    return { href: "tel:03457643643", label: "Call 03457 643 643" };
  }
  return { href: "tel:105", label: "Call 105" };
}

export function AreaCheckNextClicks({
  pagePath,
  operatorLabel,
  faultUrl,
  emergency,
}: {
  pagePath?: string | null;
  operatorLabel?: string;
  faultUrl?: string;
  emergency?: string;
}) {
  const call = emergencyTel(emergency);
  return (
    <p className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
      {pagePath && operatorLabel ? (
        <Link href={pagePath} className={LINK}>
          {operatorLabel} on Grid
        </Link>
      ) : null}
      {faultUrl ? (
        <a href={faultUrl} className={LINK} rel="noreferrer">
          Official fault page
        </a>
      ) : null}
      <a href={call.href} className={LINK}>
        {call.label}
      </a>
      <Link href="/power-cuts/reliability" className={LINK}>
        Reliability by network
      </Link>
    </p>
  );
}

export function AreaCheckResultView({ result }: { result: AreaCheckResult }) {
  switch (result.status) {
    case "invalid":
    case "unavailable":
    case "unknown":
    case "needs_full_postcode":
      return (
        <div className="flex flex-col gap-3" data-area-check={result.status}>
          <p className="text-copy-16 text-gray-1000">{result.message}</p>
          <AreaCheckNextClicks />
        </div>
      );
    case "uncovered":
    case "clear":
    case "affected":
      return (
        <div className="flex flex-col gap-3" data-area-check={result.status}>
          <p className="text-copy-16 text-gray-1000">{result.headline}</p>
          <p className="text-copy-14 text-gray-900">{result.detail}</p>
          <p className="text-copy-14 text-gray-900">
            Network operator: {result.operatorLabel}. Emergency number: {result.emergency}.
          </p>
          <AreaCheckNextClicks
            pagePath={result.pagePath}
            operatorLabel={result.operatorLabel}
            faultUrl={result.faultUrl}
            emergency={result.emergency}
          />
          {result.status === "affected" ? (
            <ol className="flex flex-col">
              {result.incidents.map((incident) => (
                <li key={incident.id} className="border-t border-gray-alpha-400 py-3">
                  <p className="text-copy-16 text-gray-1000">
                    {incident.kind === "planned" ? "Planned" : "Unplanned"}
                    {". "}
                    {incident.customersOff == null ? (
                      <Absent reason="Customer count is not published" />
                    ) : (
                      <Quantity value={formatGrouped(incident.customersOff, 0)} unit="customers" />
                    )}
                  </p>
                  <p className="text-copy-14 text-gray-900">
                    {incident.startedLabel}. {incident.restorationLabel}.
                  </p>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      );
    default: {
      const exhaustive: never = result;
      return exhaustive;
    }
  }
}

export function AreaCheck({ snapshot, nowIso }: { snapshot: PowerCutsSnapshot | null; nowIso: string }) {
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AreaCheckResult | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const lookup = await lookupArea(value);
    const next = checkPowerCutsInArea({
      raw: value,
      lookup,
      snapshot,
      now: new Date(nowIso),
    });
    setResult(next);
    const props = powerCutCheckProps(next);
    if (props) {
      trackPlausible(POWER_CUT_CHECK_EVENT, props);
    }
    setPending(false);
  }

  return (
    <section aria-labelledby="area-check" className="rounded-xl border border-gray-alpha-400 p-4" data-area-check-form="">
      <h2 id="area-check" className="text-heading-24 text-gray-1000">
        Check for power cuts in your area
      </h2>
      <p className="mt-2 max-w-3xl text-copy-14 text-gray-900">{POWER_CUTS_CHECKER_PROMPT}</p>
      <form className="mt-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(event) => void onSubmit(event)}>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-label-13 text-gray-900">
          Postcode
          <Input
            name="postcode"
            autoComplete="postal-code"
            spellCheck={false}
            value={value}
            placeholder="for example, SW1A 1AA or HU11"
            onChange={(event) => setValue(event.target.value)}
            className={FIELD}
          />
        </label>
        <button type="submit" className={BUTTON} disabled={pending}>
          {pending ? "Checking" : "Check"}
        </button>
      </form>
      {result ? (
        <div className="mt-4" aria-live="polite">
          <AreaCheckResultView result={result} />
        </div>
      ) : null}
    </section>
  );
}
