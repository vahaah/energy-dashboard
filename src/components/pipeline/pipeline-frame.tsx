"use client";

import { useSyncExternalStore } from "react";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import type { PipelineFigures, PipelineTableRow } from "@/lib/pipeline/model";
import { pipelinePreview, type PipelinePreview } from "@/lib/pipeline/preview";

function subscribePreview(): () => void {
  return () => {};
}

function previewFromLocation(): PipelinePreview | null {
  return pipelinePreview(new URLSearchParams(window.location.search).get("state"));
}

function previewOnServer(): PipelinePreview | null {
  return null;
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
  const preview = useSyncExternalStore(subscribePreview, previewFromLocation, previewOnServer);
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
