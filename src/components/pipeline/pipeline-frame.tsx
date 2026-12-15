"use client";

import { useSyncExternalStore } from "react";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import type { PipelineFigures, PipelineTableRow } from "@/lib/pipeline/model";
import { pipelinePreview, type PipelinePreview } from "@/lib/pipeline/preview";

const PREVIEW_PENDING = "pending";

function subscribePreview(): () => void {
  return () => {};
}

function previewFromLocation(): PipelinePreview | typeof PREVIEW_PENDING {
  const value = pipelinePreview(new URLSearchParams(window.location.search).get("state"));
  return value ?? PREVIEW_PENDING;
}

function previewOnServer(): typeof PREVIEW_PENDING {
  return PREVIEW_PENDING;
}

export function PipelineFrame({
  figures,
  stamp,
  stale,
  unavailable,
  pagedRows = null,
  facets = null,
}: {
  figures: PipelineFigures;
  stamp: string;
  stale: boolean;
  unavailable: boolean;
  pagedRows?: PipelineTableRow[] | null;
  facets?: { technologies: string[]; nations: string[]; total: number; pages: number } | null;
}) {
  const stored = useSyncExternalStore(subscribePreview, previewFromLocation, previewOnServer);
  const preview = stored === PREVIEW_PENDING ? null : stored;
  return (
    <PipelineBoard
      figures={figures}
      stamp={stamp}
      stale={stale || preview === "stale"}
      unavailable={unavailable || preview === "unavailable"}
      preview={preview}
      pagedRows={pagedRows}
      facets={facets}
    />
  );
}
