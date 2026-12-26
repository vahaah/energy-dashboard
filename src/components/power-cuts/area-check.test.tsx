import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AreaCheckResultView } from "@/components/power-cuts/area-check";
import { checkPowerCutsInArea } from "@/lib/power-cuts/check";
import { buildFixtureSnapshot } from "@/lib/power-cuts/fixture";

const now = new Date("2026-10-25T18:00:00.000Z");
const snapshot = buildFixtureSnapshot();

function htmlFor(result: ReturnType<typeof checkPowerCutsInArea>) {
  return renderToStaticMarkup(<AreaCheckResultView result={result} />);
}

describe("area check next clicks", () => {
  it("links a matching covered operator to its page, 105 and reliability", () => {
    const html = htmlFor(
      checkPowerCutsInArea({
        raw: "TW1 3",
        lookup: { status: "found", dnoId: "ukpn-south-east" },
        snapshot,
        now,
      }),
    );
    expect(html).toContain('data-area-check="affected"');
    expect(html).toContain('href="/power-cuts/uk-power-networks"');
    expect(html).toContain("UK Power Networks on Grid");
    expect(html).toContain('href="tel:105"');
    expect(html).toContain('href="/power-cuts/reliability"');
    expect(html).toContain("Official fault page");
  });

  it("keeps a clear covered result on the operator page", () => {
    const html = htmlFor(
      checkPowerCutsInArea({
        raw: "HU11",
        lookup: { status: "found", dnoId: "npg-yorkshire" },
        snapshot,
        now,
      }),
    );
    expect(html).toContain('data-area-check="clear"');
    expect(html).toContain('href="/power-cuts/northern-powergrid"');
    expect(html).toContain('href="/power-cuts/reliability"');
    expect(html).toContain('href="tel:105"');
  });

  it("sends uncovered operators to the official map, 105 and reliability", () => {
    for (const sample of [
      { raw: "M1 1AE", dnoId: "enwl", fault: "enwl.co.uk" },
      { raw: "G1 1AA", dnoId: "spen-distribution", fault: "spenergynetworks.co.uk" },
      { raw: "SO14 1AA", dnoId: "ssen-southern", fault: "ssen.co.uk" },
    ]) {
      const html = htmlFor(
        checkPowerCutsInArea({
          raw: sample.raw,
          lookup: { status: "found", dnoId: sample.dnoId },
          snapshot,
          now,
        }),
      );
      expect(html).toContain('data-area-check="uncovered"');
      expect(html).toContain(sample.fault);
      expect(html).toContain('href="/power-cuts/reliability"');
      expect(html).toContain('href="tel:105"');
      expect(html).not.toContain("/power-cuts/uk-power-networks");
    }

    const belfast = htmlFor(
      checkPowerCutsInArea({
        raw: "BT1 1AA",
        lookup: { status: "not_found", dnoId: null },
        snapshot,
        now,
      }),
    );
    expect(belfast).toContain('data-area-check="uncovered"');
    expect(belfast).toContain("nienetworks.co.uk");
    expect(belfast).toContain('href="tel:03457643643"');
    expect(belfast).toContain('href="/power-cuts/reliability"');
  });

  it("gives unknown, unavailable and invalid results a next click", () => {
    const unknown = htmlFor(
      checkPowerCutsInArea({
        raw: "ZZ1 1ZZ",
        lookup: { status: "not_found", dnoId: null },
        snapshot,
        now,
      }),
    );
    expect(unknown).toContain('data-area-check="unknown"');
    expect(unknown).toContain('href="/power-cuts/reliability"');
    expect(unknown).toContain('href="tel:105"');

    const unavailable = htmlFor(
      checkPowerCutsInArea({
        raw: "SW1A 1AA",
        lookup: { status: "unavailable", dnoId: null },
        snapshot,
        now,
      }),
    );
    expect(unavailable).toContain('data-area-check="unavailable"');
    expect(unavailable).toContain('href="/power-cuts/reliability"');

    const invalid = htmlFor(
      checkPowerCutsInArea({
        raw: "not a postcode",
        lookup: { status: "not_found", dnoId: null },
        snapshot,
        now,
      }),
    );
    expect(invalid).toContain('data-area-check="invalid"');
    expect(invalid).toContain('href="tel:105"');
    expect(invalid).toContain('href="/power-cuts/reliability"');
  });
});
