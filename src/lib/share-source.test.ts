import { describe, expect, it } from "vitest";
import { sharePngFilename, shareSourceLine } from "@/lib/share-source";

describe("share source line", () => {
  it("builds an X-ready citation with stamp and URL", () => {
    expect(shareSourceLine("Elexon and NESO data", "29 Dec 2026, 10:30 GMT", "/today")).toBe(
      "Source: Elexon and NESO data, 29 Dec 2026, 10:30 GMT — https://grid.vahaah.com/today",
    );
    expect(shareSourceLine("Ofgem", "", "/explained/price-cap")).toBe(
      "Source: Ofgem — https://grid.vahaah.com/explained/price-cap",
    );
    expect(
      shareSourceLine(
        "Elexon and NESO data",
        "20 Nov 2026, 10:30 GMT",
        "https://grid.vahaah.com/share/overview?date=2026-11-20&period=week",
      ),
    ).toBe(
      "Source: Elexon and NESO data, 20 Nov 2026, 10:30 GMT — https://grid.vahaah.com/share/overview?date=2026-11-20&period=week",
    );
  });

  it("names downloaded PNGs without spaces", () => {
    expect(sharePngFilename("today", "2026-12-29")).toBe("grid-today-2026-12-29.png");
    expect(sharePngFilename("power-cuts")).toBe("grid-power-cuts.png");
    expect(sharePngFilename("price-cap")).toBe("grid-price-cap.png");
    expect(sharePngFilename("warnings")).toBe("grid-warnings.png");
  });
});
