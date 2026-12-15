import { revalidatePath } from "next/cache";

/** Refresh the warnings pages and the today card. `/` stays on its own 300s revalidate. */
export function revalidateWarnings(): void {
  revalidatePath("/system/warnings");
  revalidatePath("/system/warnings/[date]", "page");
  revalidatePath("/system/warnings/feed.xml");
  revalidatePath("/system/warnings/notices.json");
  revalidatePath("/system/warnings/notices.csv");
  revalidatePath("/today");
  revalidatePath("/api/health");
}
