import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/lib/og/fonts";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "@/lib/site";

export async function renderBarChartOg(input: {
  title: string;
  subtitle: string;
  bars: readonly { label: string; value: number }[];
  source: string;
}): Promise<ImageResponse> {
  const fonts = await loadOgFonts();
  const max = Math.max(...input.bars.map((bar) => bar.value), 1);
  const cache = "public, s-maxage=86400, stale-while-revalidate=604800";
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0a0a0a",
        color: "#ededed",
        padding: "48px 56px",
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 22, color: "#a1a1a1" }}>Grid</div>
        <div style={{ fontSize: 48, fontWeight: 600, marginTop: 12 }}>{input.title}</div>
        <div style={{ fontSize: 22, color: "#a1a1a1", marginTop: 8 }}>{input.subtitle}</div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", height: 280, gap: 6 }}>
        {input.bars.map((bar) => (
          <div
            key={bar.label}
            style={{
              display: "flex",
              flex: 1,
              height: Math.max(4, Math.round((bar.value / max) * 280)),
              background: "#f97316",
              borderRadius: 2,
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, color: "#a1a1a1" }}>
        <div>{input.bars[0]?.label ?? ""}</div>
        <div>{input.source}</div>
        <div>{input.bars[input.bars.length - 1]?.label ?? ""}</div>
      </div>
    </div>,
    {
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      fonts,
      headers: {
        "Cache-Control": cache,
        "CDN-Cache-Control": cache,
        "Vercel-CDN-Cache-Control": cache,
      },
    },
  );
}
