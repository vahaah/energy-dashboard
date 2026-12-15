"use client";

import { useState } from "react";
import { embedSnippet, shareIntentUrl, trackPlausible } from "@/lib/plausible-events";

const BUTTON =
  "inline-flex h-8 min-h-11 items-center justify-center rounded-md border border-gray-alpha-400 bg-background-100 px-3 text-label-13 text-gray-1000 sm:min-h-8";

export function ShareKit({
  url,
  title,
  citation,
  embedUrl,
}: {
  url: string;
  title: string;
  citation?: string;
  embedUrl?: string;
}) {
  const [notice, setNotice] = useState("");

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

  return (
    <div className="flex flex-wrap items-center gap-2" data-share-kit>
      {url ? (
        <button type="button" className={BUTTON} onClick={() => void copy(absolute(url), "copy-link", "Link copied")}>
          Copy link
        </button>
      ) : null}
      {citation ? (
        <button
          type="button"
          className={BUTTON}
          aria-label={notice === "Citation copied" ? "Citation copied" : "Copy citation"}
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
