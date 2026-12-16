import { renderPreparedOgCard } from "@/lib/og/response";
import { buildWarningDayOgCard, buildWarningsUnavailableOgCard } from "@/lib/warnings/og";
import { buildWarningsView } from "@/lib/warnings/present";
import { loadWarningsArchive } from "@/lib/warnings/reader";

export const revalidate = 900;
export const alt = "GB grid warning day";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CACHE = "public, s-maxage=900, stale-while-revalidate=86400";

export default async function WarningDayOpenGraphImage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const loaded = await loadWarningsArchive();
  const card =
    loaded.status === "ready"
      ? buildWarningDayOgCard(buildWarningsView(loaded.archive), date)
      : buildWarningsUnavailableOgCard();
  return renderPreparedOgCard(card, CACHE);
}
