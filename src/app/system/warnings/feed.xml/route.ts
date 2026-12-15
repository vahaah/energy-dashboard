import { warningsAtom } from "@/lib/warnings/feed";
import { loadWarningsArchive } from "@/lib/warnings/reader";

export const dynamic = "force-static";
export const revalidate = 900;

export async function GET(): Promise<Response> {
  const archive = await loadWarningsArchive();
  return new Response(warningsAtom(archive), {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=86400",
    },
  });
}
