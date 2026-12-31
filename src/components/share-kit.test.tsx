import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ShareKit } from "@/components/share-kit";

describe("share kit", () => {
  it("renders copy image, download PNG and copy source line when those props are set", () => {
    const html = renderToStaticMarkup(
      <ShareKit
        url="https://grid.vahaah.com/today"
        title="GB electricity today"
        citation="Grid, today"
        imageUrl="/og?page=today"
        imageFilename="grid-today-2026-12-29.png"
        sourceLine="Source: Elexon and NESO data, 29 Dec 2026, 10:30 GMT — https://grid.vahaah.com/today"
      />,
    );
    expect(html).toContain("Copy link");
    expect(html).toContain("Copy image");
    expect(html).toContain("Download PNG");
    expect(html).toContain("Copy source line");
    expect(html).toContain("Cite this");
    expect(html).toContain("X");
    expect(html).toContain("LinkedIn");
    expect(html).toContain("Bluesky");
    expect(html).toContain("data-share-kit");
    expect(html).toContain("Share");
    expect(html).toContain("aria-expanded");
  });

  it("keeps citation-only kits free of image actions", () => {
    const html = renderToStaticMarkup(
      <ShareKit url="" title="Power cuts" citation="Grid, power cuts" />,
    );
    expect(html).toContain("Cite this");
    expect(html).not.toContain("Copy image");
    expect(html).not.toContain("Download PNG");
  });
});
