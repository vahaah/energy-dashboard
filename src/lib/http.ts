import type { SnapshotIntegrityReport } from "@/lib/snapshot-integrity";

/** One attempt, then two retries. 429, 5xx, timeouts, and network errors retry. */
export const HTTP_ATTEMPTS = 3;
export const HTTP_BACKOFF_MS = [200, 800] as const;
export const HTTP_TIMEOUT_MS = 12_000;

type FetchOptions = RequestInit & {
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Drop query credentials before an error string is logged or stored. */
export function redactFetchUrl(url: string): string {
  return url.replace(/([?&](?:api_key|apikey|token)=)[^&]*/gi, "$1[redacted]");
}

function retryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

class HttpStatusError extends Error {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`HTTP ${status} for ${redactFetchUrl(url)}`);
    this.name = "HttpStatusError";
    this.status = status;
  }
}

async function fetchOk(url: string, options?: FetchOptions): Promise<Response> {
  const { timeoutMs = HTTP_TIMEOUT_MS, sleep = delay, ...init } = options ?? {};
  let last: unknown;
  for (let attempt = 0; attempt < HTTP_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        const error = new HttpStatusError(response.status, url);
        if (!retryableStatus(response.status)) {
          throw error;
        }
        last = error;
      } else {
        return response;
      }
    } catch (error) {
      if (error instanceof HttpStatusError && !retryableStatus(error.status)) {
        throw error;
      }
      last = error;
    }
    const wait = HTTP_BACKOFF_MS[attempt];
    if (wait == null) {
      break;
    }
    await sleep(wait);
  }
  if (last instanceof Error) {
    throw last;
  }
  throw new Error(`request failed for ${redactFetchUrl(url)}`);
}

export async function fetchJson<T>(url: string, options?: FetchOptions): Promise<T> {
  const response = await fetchOk(url, options);
  return (await response.json()) as T;
}

export async function fetchText(url: string, options?: FetchOptions): Promise<string> {
  const response = await fetchOk(url, options);
  return await response.text();
}

export async function fetchBytes(url: string, options?: FetchOptions): Promise<Uint8Array> {
  const response = await fetchOk(url, options);
  return new Uint8Array(await response.arrayBuffer());
}

export type SourceStatus = {
  source: string;
  ok: boolean;
  rows?: number;
  error?: string;
};

export type CollectionResult = {
  rows: Record<string, unknown>[];
  sources: SourceStatus[];
  integrity?: SnapshotIntegrityReport;
};

export function sourceStatusesHaveFailure(statuses: SourceStatus[]): boolean {
  return statuses.some((status) => !status.ok);
}

export function collectionIfSourcesOk(
  rows: Record<string, unknown>[],
  sources: SourceStatus[]
): CollectionResult {
  if (sourceStatusesHaveFailure(sources)) {
    return { rows: [], sources };
  }
  return { rows, sources };
}
