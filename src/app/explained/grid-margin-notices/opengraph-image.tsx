import { gridEyebrow, type OgCard } from "@/lib/og/model";
import { renderPreparedOgCard } from "@/lib/og/response";
import { EXPLAINER_H1 } from "@/lib/warnings/copy";

export const revalidate = 86_400;
export const alt = "Grid margin notices explained";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CARD: OgCard = {
  eyebrow: gridEyebrow("Explained"),
  title: EXPLAINER_H1,
  kicker: "A margin notice asks for a larger cushion. It is not a blackout warning.",
  metrics: [
    { label: "Outlook", value: "5.9 GW" },
    { label: "Margin", value: "9.5%" },
  ],
  mix: [],
  stamp: "Winter Outlook 2026/27",
  source: "NESO, Elexon BMRS",
  cached: false,
};

export default function ExplainerOpenGraphImage() {
  return renderPreparedOgCard(CARD, "public, s-maxage=86400, stale-while-revalidate=604800");
}
