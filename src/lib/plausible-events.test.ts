import { describe, expect, it } from "vitest";
import { embedSnippet, shareIntentUrl, trackPlausible } from "@/lib/plausible-events";

describe("plausible share events", () => {
  it("queues share, copy, cite and embed on the existing function", () => {
    const calls: unknown[][] = [];
    const plausible = (...args: unknown[]) => {
      calls.push(args);
    };
    trackPlausible("share", { network: "x", path: "/gas" }, { plausible });
    trackPlausible("copy-link", { path: "/gas" }, { plausible });
    trackPlausible("cite", { path: "/gas" }, { plausible });
    trackPlausible("embed", { path: "/gas" }, { plausible });
    trackPlausible("power_cut_check", { outcome: "clear", operator: "ukpn" }, { plausible });
    expect(calls.map((call) => call[0])).toEqual(["share", "copy-link", "cite", "embed", "power_cut_check"]);
    expect(shareIntentUrl("x", "https://grid.vahaah.com/gas", "Gas")).toContain("twitter.com/intent/tweet");
    expect(shareIntentUrl("linkedin", "https://grid.vahaah.com/gas", "Gas")).toContain("linkedin.com/sharing");
    expect(shareIntentUrl("bluesky", "https://grid.vahaah.com/gas", "Gas")).toContain("bsky.app/intent/compose");
    expect(embedSnippet("https://grid.vahaah.com/power-cuts/reliability/embed", "Reliability")).toContain("<iframe");
  });
});
