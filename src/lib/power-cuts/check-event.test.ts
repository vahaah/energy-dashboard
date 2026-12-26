import { describe, expect, it } from "vitest";
import { trackPlausible } from "@/lib/plausible-events";
import { checkPowerCutsInArea } from "@/lib/power-cuts/check";
import { powerCutCheckProps, POWER_CUT_CHECK_EVENT } from "@/lib/power-cuts/check-event";
import { buildFixtureSnapshot } from "@/lib/power-cuts/fixture";

const now = new Date("2026-10-25T18:00:00.000Z");
const snapshot = buildFixtureSnapshot();

function assertNoPostcode(value: unknown, postcode: string) {
  const encoded = JSON.stringify(value);
  expect(encoded).not.toContain(postcode);
  expect(encoded.toLowerCase()).not.toContain(postcode.toLowerCase().replace(/\s+/g, ""));
  expect(encoded).not.toMatch(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i);
}

describe("power cut check event", () => {
  it("maps completed checks to categorical props and never includes the postcode", () => {
    const postcode = "TW1 3";
    const match = checkPowerCutsInArea({
      raw: postcode,
      lookup: { status: "found", dnoId: "ukpn-south-east" },
      snapshot,
      now,
    });
    const matchProps = powerCutCheckProps(match);
    expect(matchProps).toEqual({ outcome: "match", operator: "ukpn" });
    assertNoPostcode(matchProps, postcode);

    const clear = checkPowerCutsInArea({
      raw: "SW1A 1AA",
      lookup: { status: "found", dnoId: "ukpn-london" },
      snapshot,
      now,
    });
    expect(powerCutCheckProps(clear)).toEqual({ outcome: "clear", operator: "ukpn" });
    assertNoPostcode(powerCutCheckProps(clear), "SW1A 1AA");

    const uncovered = checkPowerCutsInArea({
      raw: "M1 1AE",
      lookup: { status: "found", dnoId: "enwl" },
      snapshot,
      now,
    });
    expect(powerCutCheckProps(uncovered)).toEqual({ outcome: "uncovered", operator: "other" });
    assertNoPostcode(powerCutCheckProps(uncovered), "M1 1AE");

    const missing = checkPowerCutsInArea({
      raw: "ZZ1 1ZZ",
      lookup: { status: "not_found", dnoId: null },
      snapshot,
      now,
    });
    expect(powerCutCheckProps(missing)).toEqual({ outcome: "not_found", operator: "unknown" });
    assertNoPostcode(powerCutCheckProps(missing), "ZZ1 1ZZ");

    const unavailable = checkPowerCutsInArea({
      raw: "HU11",
      lookup: { status: "unavailable", dnoId: null },
      snapshot,
      now,
    });
    expect(powerCutCheckProps(unavailable)).toEqual({ outcome: "unavailable", operator: "unknown" });
    assertNoPostcode(powerCutCheckProps(unavailable), "HU11");
  });

  it("fires power_cut_check with categorical props only", () => {
    const calls: unknown[][] = [];
    const plausible = (...args: unknown[]) => {
      calls.push(args);
    };
    const postcode = "SW1A 1AA";
    const result = checkPowerCutsInArea({
      raw: postcode,
      lookup: { status: "found", dnoId: "ukpn-london" },
      snapshot,
      now,
    });
    const props = powerCutCheckProps(result);
    expect(props).not.toBeNull();
    if (!props) {
      return;
    }
    trackPlausible(POWER_CUT_CHECK_EVENT, props, { plausible });
    expect(calls).toEqual([["power_cut_check", { props: { outcome: "clear", operator: "ukpn" } }]]);
    expect(Object.keys(props).toSorted()).toEqual(["operator", "outcome"]);
    assertNoPostcode(calls, postcode);
  });
});
