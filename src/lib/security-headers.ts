/** Shared response headers. Homepage stays force-static, so CSP cannot use a nonce. */

export const BASEMAP_BLOB_ORIGIN = "https://aujfmochsacsguyo.public.blob.vercel-storage.com";

export const EMBED_FRAME_PATHS = [
  "/explained/price-cap/history/embed",
  "/power-cuts/reliability/embed",
] as const;

export function isEmbedFramePath(pathname: string): boolean {
  return (EMBED_FRAME_PATHS as readonly string[]).includes(pathname);
}

export function contentSecurityPolicy(input: {
  embed?: boolean;
  dev?: boolean;
} = {}): string {
  const scriptSrc = ["'self'", "'unsafe-inline'", ...(input.dev ? ["'unsafe-eval'"] : [])].join(" ");
  const frameAncestors = input.embed ? "*" : "'self'";
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${BASEMAP_BLOB_ORIGIN} blob:`,
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
}

export function documentSecurityHeaders(input: {
  embed?: boolean;
  dev?: boolean;
} = {}): Array<{ key: string; value: string }> {
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Content-Security-Policy", value: contentSecurityPolicy(input) },
  ];
  return headers;
}
