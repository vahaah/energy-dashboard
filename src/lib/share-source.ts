import { SITE_ORIGIN } from "@/lib/site";

/** X-ready source line: timestamp, primary source, page URL. */
export function shareSourceLine(sources: string, stamp: string, path: string): string {
  const url = path.startsWith("http://") || path.startsWith("https://") ? path : `${SITE_ORIGIN}${path === "/" ? "/" : path}`;
  const when = stamp.trim();
  if (!when) {
    return `Source: ${sources} — ${url}`;
  }
  return `Source: ${sources}, ${when} — ${url}`;
}

export function sharePngFilename(slug: string, londonDate?: string | null): string {
  if (londonDate && /^\d{4}-\d{2}-\d{2}$/.test(londonDate)) {
    return `grid-${slug}-${londonDate}.png`;
  }
  return `grid-${slug}.png`;
}
