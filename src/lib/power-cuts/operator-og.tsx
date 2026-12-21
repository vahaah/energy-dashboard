import { formatGrouped } from "@/lib/format/quantity";
import { gridEyebrow, type OgCard } from "@/lib/og/model";
import { renderPreparedOgCard } from "@/lib/og/response";
import { buildOperatorPageModel } from "@/lib/power-cuts/operator-model";
import type { OperatorPage } from "@/lib/power-cuts/operators";
import { loadPowerCutsSnapshot } from "@/lib/power-cuts/reader";

const CACHE = "public, s-maxage=300, stale-while-revalidate=86400";

export async function operatorOpenGraphImage(page: OperatorPage) {
  const snapshot = await loadPowerCutsSnapshot();
  const model = snapshot ? buildOperatorPageModel(page.operator, snapshot, new Date(), null) : null;
  const card: OgCard = model
    ? {
        eyebrow: gridEyebrow("Power cuts"),
        title: page.h1,
        kicker: "Reported incidents, updated every 15 minutes.",
        metrics: [
          { label: "Incidents", value: formatGrouped(model.incidents, 0) },
          {
            label: "Customers off",
            value: model.customersOff == null ? "—" : formatGrouped(model.customersOff, 0),
          },
        ],
        mix: [],
        stamp: null,
        source: page.h1.replace(" power cuts", ""),
        cached: false,
      }
    : {
        eyebrow: gridEyebrow("Power cuts"),
        title: page.h1,
        kicker: "Not yet available",
        metrics: [],
        mix: [],
        stamp: null,
        source: page.h1.replace(" power cuts", ""),
        cached: false,
      };
  return renderPreparedOgCard(card, CACHE);
}
