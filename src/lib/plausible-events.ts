export const PLAUSIBLE_CUSTOM_EVENTS = ["share", "copy-link", "cite", "embed", "power_cut_check"] as const;

export type PlausibleCustomEvent = (typeof PLAUSIBLE_CUSTOM_EVENTS)[number];

type PlausibleFn = ((event: string, options?: { props?: Record<string, string> }) => void) & {
  q?: unknown[];
};

export function trackPlausible(
  event: PlausibleCustomEvent,
  props?: Record<string, string>,
  target?: { plausible?: PlausibleFn },
): void {
  const host = target ?? (typeof window === "undefined" ? undefined : (window as { plausible?: PlausibleFn }));
  const plausible = host?.plausible;
  if (typeof plausible !== "function") {
    return;
  }
  if (props && Object.keys(props).length > 0) {
    plausible(event, { props });
    return;
  }
  plausible(event);
}

export function shareIntentUrl(network: "x" | "linkedin" | "bluesky", pageUrl: string, title: string): string {
  const url = encodeURIComponent(pageUrl);
  const text = encodeURIComponent(title);
  switch (network) {
    case "x":
      return `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    case "bluesky":
      return `https://bsky.app/intent/compose?text=${text}%20${url}`;
    default: {
      const exhaustive: never = network;
      return exhaustive;
    }
  }
}

export function embedSnippet(src: string, title: string): string {
  return `<iframe src="${src}" title="${title}" width="100%" height="640" style="border:0" loading="lazy"></iframe>`;
}
