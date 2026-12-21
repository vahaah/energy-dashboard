import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DataState } from "@/lib/data-state";
import {
  POSTCODE_LATEST_PATH,
  hasPostcodeBlobStore,
  parsePostcodePointer,
  postcodeShardPath,
  postcodeStore,
  type PostcodeObjectStore,
} from "@/lib/postcode/blob";
import { normalizePostcode, splitNormalised } from "@/lib/postcode/parse";
import { postcodeLookupFileSchema, postcodeRowSchema, type PostcodeRow } from "@/lib/postcode/rows";

export type PostcodeLookupHit = {
  available: true;
  row: PostcodeRow | null;
  state: DataState | null;
};

export type PostcodeLookup = PostcodeLookupHit | { available: false };

export type PostcodeReader = {
  lookup(normalised: string): Promise<PostcodeLookup>;
  lookupOutward?(outward: string): Promise<PostcodeLookup>;
};

function uniqueBy<T>(values: Array<T | null>, key: (value: T) => string): T | null {
  const present = values.filter((value): value is T => value != null);
  if (present.length === 0) {
    return null;
  }
  const first = present[0];
  if (!first || present.some((value) => key(value) !== key(first))) {
    return null;
  }
  return first;
}

/** One row for an outward code. Mixed areas stay empty rather than picking one. */
export function aggregateOutwardRows(rows: readonly PostcodeRow[]): PostcodeRow | null {
  if (rows.length === 0) {
    return null;
  }
  const active = rows.filter((row) => !row.terminated);
  if (active.length === 0) {
    return { la: null, dno: null, ci: null, terminated: true };
  }
  return {
    la: uniqueBy(active.map((row) => row.la), (value) => value.code),
    dno: uniqueBy(active.map((row) => row.dno), (value) => value.id),
    ci: uniqueBy(active.map((row) => row.ci), (value) => String(value.id)),
    terminated: false,
  };
}

type ShardFile = {
  rows: Record<string, PostcodeRow>;
};

const shardCache = new Map<string, ShardFile>();
let pointerCache: string | null = null;

export function resetPostcodeReaderForTests(): void {
  shardCache.clear();
  pointerCache = null;
}

export function fixturePostcodeLookup(cwd = process.cwd()): Map<string, PostcodeRow> {
  const file = postcodeLookupFileSchema.parse(
    JSON.parse(readFileSync(join(cwd, "tests/fixtures/postcodes/lookup.json"), "utf8")),
  );
  return new Map(Object.entries(file.rows));
}

export function fixturePostcodeReader(cwd = process.cwd()): PostcodeReader {
  const rows = fixturePostcodeLookup(cwd);
  return {
    async lookup(normalised) {
      return { available: true, row: rows.get(normalised) ?? null, state: null };
    },
    async lookupOutward(outward) {
      const matched = [...rows.entries()]
        .filter(([key]) => normalizePostcode(key)?.outward === outward)
        .map(([, row]) => row);
      return { available: true, row: aggregateOutwardRows(matched), state: null };
    },
  };
}

function parseShard(body: string): ShardFile | null {
  try {
    const parsed = JSON.parse(body) as { rows?: unknown };
    if (!parsed.rows || typeof parsed.rows !== "object") {
      return null;
    }
    const rows: Record<string, PostcodeRow> = {};
    for (const [inward, value] of Object.entries(parsed.rows)) {
      const row = postcodeRowSchema.safeParse(value);
      if (!row.success) {
        return null;
      }
      rows[inward] = row.data;
    }
    return { rows };
  } catch {
    return null;
  }
}

async function readPointer(store: PostcodeObjectStore): Promise<{ releaseId: string; stale: boolean } | null> {
  try {
    const pointerFile = await store.get(POSTCODE_LATEST_PATH);
    if (!pointerFile) {
      return null;
    }
    const pointer = parsePostcodePointer(pointerFile.body);
    if (!pointer) {
      return pointerCache ? { releaseId: pointerCache, stale: true } : null;
    }
    pointerCache = pointer.release_id;
    return { releaseId: pointer.release_id, stale: false };
  } catch {
    return pointerCache ? { releaseId: pointerCache, stale: true } : null;
  }
}

export function blobPostcodeReader(store: PostcodeObjectStore = postcodeStore()): PostcodeReader {
  return {
    async lookup(normalised) {
      const parsed = splitNormalised(normalised);
      if (!parsed) {
        return { available: true, row: null, state: null };
      }
      const pointer = await readPointer(store);
      if (!pointer) {
        return { available: false };
      }
      const path = postcodeShardPath(pointer.releaseId, parsed.outward);
      try {
        const shardFile = await store.get(path);
        if (!shardFile) {
          return { available: true, row: null, state: pointer.stale ? "stale" : null };
        }
        const shard = parseShard(shardFile.body);
        if (!shard) {
          const cached = shardCache.get(path);
          if (cached) {
            return { available: true, row: cached.rows[parsed.inward] ?? null, state: "stale" };
          }
          return { available: false };
        }
        shardCache.set(path, shard);
        return {
          available: true,
          row: shard.rows[parsed.inward] ?? null,
          state: pointer.stale ? "stale" : null,
        };
      } catch {
        const cached = shardCache.get(path);
        if (cached) {
          return { available: true, row: cached.rows[parsed.inward] ?? null, state: "stale" };
        }
        return { available: false };
      }
    },
    async lookupOutward(outward) {
      const pointer = await readPointer(store);
      if (!pointer) {
        return { available: false };
      }
      const path = postcodeShardPath(pointer.releaseId, outward);
      try {
        const shardFile = await store.get(path);
        if (!shardFile) {
          return { available: true, row: null, state: pointer.stale ? "stale" : null };
        }
        const shard = parseShard(shardFile.body);
        if (!shard) {
          const cached = shardCache.get(path);
          if (cached) {
            return { available: true, row: aggregateOutwardRows(Object.values(cached.rows)), state: "stale" };
          }
          return { available: false };
        }
        shardCache.set(path, shard);
        return {
          available: true,
          row: aggregateOutwardRows(Object.values(shard.rows)),
          state: pointer.stale ? "stale" : null,
        };
      } catch {
        const cached = shardCache.get(path);
        if (cached) {
          return { available: true, row: aggregateOutwardRows(Object.values(cached.rows)), state: "stale" };
        }
        return { available: false };
      }
    },
  };
}

/**
 * Lookup source. A deploy with the private directory store reads Blob.
 * The public tiles token is not this store. Tests, CI, and local builds leave
 * both directory variables unset and use the fixture.
 */
export function getPostcodeReader(): PostcodeReader {
  if (hasPostcodeBlobStore() && !process.env.VITEST) {
    return blobPostcodeReader();
  }
  return fixturePostcodeReader();
}
