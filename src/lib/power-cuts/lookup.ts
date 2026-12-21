import type { AreaLookup } from "@/lib/power-cuts/check";

/** Map a postcode API response. Any non-OK status, including 429, is unavailable. */
export async function readPostcodeLookupResponse(response: Response): Promise<AreaLookup> {
  if (!response.ok) {
    return { status: "unavailable", dnoId: null };
  }
  try {
    const body = (await response.json()) as { status?: string; dno?: { id?: string } | null };
    if (body.status === "found") {
      return { status: "found", dnoId: body.dno?.id ?? null };
    }
    return { status: "not_found", dnoId: null };
  } catch {
    return { status: "unavailable", dnoId: null };
  }
}

export async function lookupArea(postcode: string): Promise<AreaLookup> {
  try {
    const response = await fetch("/api/v1/postcode", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ postcode }),
    });
    return readPostcodeLookupResponse(response);
  } catch {
    return { status: "unavailable", dnoId: null };
  }
}
