"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Input } from "@ui-sdk/react/input";
import { Absent } from "@/components/ui/absent";
import { Quantity } from "@/components/ui/quantity";
import { formatGrouped } from "@/lib/format/quantity";
import { checkPowerCutsInArea, type AreaCheckResult, type AreaLookup } from "@/lib/power-cuts/check";
import type { PowerCutsSnapshot } from "@/lib/power-cuts/schema";

const FIELD =
  "h-11 min-h-11 w-full min-w-0 rounded-lg border border-gray-alpha-400 bg-background-100 px-3 text-copy-14 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";
const BUTTON =
  "inline-flex h-11 min-h-11 items-center justify-center rounded-lg bg-gray-1000 px-4 text-copy-14 text-background-100 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none disabled:opacity-40";
const LINK =
  "inline-flex min-h-11 items-center text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

async function lookupArea(postcode: string): Promise<AreaLookup> {
  try {
    const response = await fetch("/api/v1/postcode", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ postcode }),
    });
    if (response.status === 503) {
      return { status: "unavailable", dnoId: null };
    }
    const body = (await response.json()) as { status?: string; dno?: { id?: string } | null };
    if (body.status === "found") {
      return { status: "found", dnoId: body.dno?.id ?? null };
    }
    return { status: "not_found", dnoId: null };
  } catch {
    return { status: "unavailable", dnoId: null };
  }
}

function Result({ result }: { result: AreaCheckResult }) {
  switch (result.status) {
    case "invalid":
    case "unavailable":
    case "unknown":
    case "needs_full_postcode":
      return <p className="text-copy-16 text-gray-1000">{result.message}</p>;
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
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {result.pagePath ? (
              <Link href={result.pagePath} className={LINK}>
                {result.operatorLabel} on Grid
              </Link>
            ) : null}
            <a href={result.faultUrl} className={LINK} rel="noreferrer">
              Official fault page
            </a>
          </p>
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
    setResult(
      checkPowerCutsInArea({
        raw: value,
        lookup,
        snapshot,
        now: new Date(nowIso),
      }),
    );
    setPending(false);
  }

  return (
    <section aria-labelledby="area-check" className="rounded-xl border border-gray-alpha-400 p-4" data-area-check-form="">
      <h2 id="area-check" className="text-heading-24 text-gray-1000">
        Check for power cuts in your area
      </h2>
      <p className="mt-2 max-w-3xl text-copy-14 text-gray-900">
        Enter a UK postcode or outward code. Grid looks up the network operator and matches reported incidents. This is
        not a meter lookup.
      </p>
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
          <Result result={result} />
        </div>
      ) : null}
    </section>
  );
}
