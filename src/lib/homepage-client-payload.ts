import {
  compactDashboardPayload,
  type DashboardPayload,
} from "@/lib/dashboard-payload-model";
import type { EnergySnapshot } from "@/lib/types";

/**
 * Homepage RSC props. Re-compacts a hydrated fallback payload, then keeps only
 * the snapshot fields the charts and headline demand read.
 */
export function slimHomepageClientPayload(payload: DashboardPayload): DashboardPayload {
  const compact = compactDashboardPayload(payload);
  return {
    ...compact,
    snapshots: compact.snapshots.map(slimChartSnapshot),
    headlineSnapshots: compact.headlineSnapshots.map(slimChartSnapshot),
    facts: {
      ...compact.facts,
      mixSnapshot: compact.facts.mixSnapshot ? slimChartSnapshot(compact.facts.mixSnapshot) : null,
    },
  };
}

export function slimChartSnapshot(snapshot: EnergySnapshot): EnergySnapshot {
  return {
    timestamp: snapshot.timestamp,
    carbon_intensity: roundOrNull(snapshot.carbon_intensity, 0),
    carbon_forecast: roundOrNull(snapshot.carbon_forecast, 0),
    carbon_index: snapshot.carbon_index,
    demand_mw: roundOrNull(snapshot.demand_mw, 0),
    price_gbp_mwh: roundOrNull(snapshot.price_gbp_mwh, 2),
    price_mid_gbp_mwh: roundOrNull(snapshot.price_mid_gbp_mwh ?? null, 2),
  } as EnergySnapshot;
}

function roundOrNull(value: number | null, digits: number): number | null {
  if (value == null || !Number.isFinite(value)) {
    return null;
  }
  if (digits === 0) {
    return Math.round(value);
  }
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
