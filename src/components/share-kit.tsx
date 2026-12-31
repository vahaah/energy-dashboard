"use client";

import { useState } from "react";
import { embedSnippet, shareIntentUrl, trackPlausible } from "@/lib/plausible-events";

const BUTTON =
  "inline-flex h-8 min-h-11 max-w-full items-center justify-center rounded-md border border-gray-alpha-400 bg-background-100 px-3 text-label-13 text-gray-1000 sm:min-h-8";

export function ShareKit({
  url,
  title,
  citation,
  embedUrl,
  imageUrl,
  imageFilename,
  sourceLine,
}: {
  url: string;
  title: string;
  citation?: string;
  embedUrl?: string;
  imageUrl?: string;
  imageFilename?: string;
  sourceLine?: string;
}) {
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState(false);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 1400);
  }

  async function copy(text: string, event: "copy-link" | "cite" | "embed", message: string) {
    try {
      await navigator.clipboard.writeText(text);
      trackPlausible(event, { path: pathOf(url || embedUrl || "") });
      flash(message);
    } catch {
      flash("Copy failed");
    }
  }

  async function copySource() {
    if (!sourceLine) {
      return;
    }
    try {
      await navigator.clipboard.writeText(sourceLine);
      trackPlausible("share", { path: pathOf(url), action: "copy-source" });
      flash("Source copied");
    } catch {
      flash("Copy failed");
    }
  }

  async function copyImage() {
    if (!imageUrl) {
      return;
    }
    const path = pathOf(url);
    try {
      const blob = await fetchPng(imageUrl);
      if (typeof ClipboardItem === "function" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        trackPlausible("share", { path, action: "copy-image" });
        flash("Copied");
        return;
      }
      downloadBlob(blob, imageFilename ?? "grid.png");
      trackPlausible("share", { path, action: "download-image" });
      flash("Saved");
    } catch {
      try {
        const blob = await fetchPng(imageUrl);
        downloadBlob(blob, imageFilename ?? "grid.png");
        trackPlausible("share", { path, action: "download-image" });
        flash("Saved");
      } catch {
        flash("Copy failed");
      }
    }
  }

  async function downloadImage() {
    if (!imageUrl) {
      return;
    }
    try {
      const blob = await fetchPng(imageUrl);
      downloadBlob(blob, imageFilename ?? "grid.png");
      trackPlausible("share", { path: pathOf(url), action: "download-image" });
      flash("Saved");
    } catch {
      flash("Download failed");
    }
  }

  const actions = (
    <>
      {url ? (
        <button type="button" className={BUTTON} onClick={() => void copy(absolute(url), "copy-link", "Link copied")}>
          Copy link
        </button>
      ) : null}
      {imageUrl ? (
        <>
          <button
            type="button"
            className={BUTTON}
            aria-label={notice === "Copied" ? "Image copied" : "Copy image"}
            onClick={() => void copyImage()}
          >
            {notice === "Copied" ? "Copied" : "Copy image"}
          </button>
          <button
            type="button"
            className={BUTTON}
            aria-label={notice === "Saved" ? "PNG saved" : "Download PNG"}
            onClick={() => void downloadImage()}
          >
            {notice === "Saved" ? "Saved" : "Download PNG"}
          </button>
        </>
      ) : null}
      {sourceLine ? (
        <button
          type="button"
          className={BUTTON}
          aria-label={notice === "Source copied" ? "Source line copied" : "Copy source line"}
          onClick={() => void copySource()}
        >
          {notice === "Source copied" ? "Copied" : "Copy source line"}
        </button>
      ) : null}
      {citation ? (
        <button
          type="button"
          className={BUTTON}
          onClick={() => void copy(citation, "cite", "Citation copied")}
        >
          {notice === "Citation copied" ? "Copied" : "Cite this"}
        </button>
      ) : null}
      {url ? (
        <>
          <ShareLink network="x" url={url} title={title} label="X" />
          <ShareLink network="linkedin" url={url} title={title} label="LinkedIn" />
          <ShareLink network="bluesky" url={url} title={title} label="Bluesky" />
        </>
      ) : null}
      {embedUrl ? (
        <button
          type="button"
          className={BUTTON}
          onClick={() => void copy(embedSnippet(absolute(embedUrl), title), "embed", "Embed copied")}
        >
          {notice === "Embed copied" ? "Copied" : "Copy embed"}
        </button>
      ) : null}
    </>
  );

  return (
    <div className="max-w-full" data-share-kit>
      <button
        type="button"
        className={`${BUTTON} sm:hidden`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        Share
      </button>
      <div
        className={`${open ? "mt-2 flex" : "hidden"} max-w-full flex-wrap items-center gap-2 sm:mt-0 sm:flex`}
      >
        {actions}
      </div>
      <span className="sr-only" aria-live="polite">
        {notice}
      </span>
    </div>
  );
}

function ShareLink({
  network,
  url,
  title,
  label,
}: {
  network: "x" | "linkedin" | "bluesky";
  url: string;
  title: string;
  label: string;
}) {
  return (
    <a
      href={shareIntentUrl(network, absolute(url), title)}
      target="_blank"
      rel="noopener noreferrer"
      className={BUTTON}
      onClick={() => trackPlausible("share", { path: pathOf(url), network })}
    >
      {label}
    </a>
  );
}

async function fetchPng(imageUrl: string): Promise<Blob> {
  const response = await fetch(absolute(imageUrl));
  if (!response.ok) {
    throw new Error("png");
  }
  const blob = await response.blob();
  if (blob.type && blob.type !== "image/png") {
    return new Blob([blob], { type: "image/png" });
  }
  return blob.type ? blob : new Blob([blob], { type: "image/png" });
}

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1_000);
}

function absolute(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (typeof window === "undefined") {
    return url;
  }
  return new URL(url, window.location.origin).href;
}

function pathOf(url: string): string {
  try {
    return new URL(absolute(url)).pathname;
  } catch {
    return url;
  }
}
