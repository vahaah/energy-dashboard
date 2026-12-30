"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";

/**
 * The dialog chunk, /search/assets.json and /search/projects.json load on the
 * first open. The header button stays on every page, including /, without that
 * code in the initial bundle.
 */
const AssetSearchDialog = dynamic(
  () => import("@/components/asset-search-dialog").then((module) => module.AssetSearchDialog),
  { ssr: false },
);

let dialogOpen = false;
let opener: HTMLButtonElement | null = null;
const dialogListeners = new Set<() => void>();

function emitDialog() {
  for (const listener of dialogListeners) {
    listener();
  }
}

function subscribeDialog(listener: () => void) {
  dialogListeners.add(listener);
  return () => {
    dialogListeners.delete(listener);
  };
}

function showDialog(button: HTMLButtonElement | null) {
  opener = button;
  dialogOpen = true;
  emitDialog();
}

function hideDialog() {
  dialogOpen = false;
  emitDialog();
  // The dialog's cleanup removes `inert` after this call. Focusing inside an
  // inert header does nothing, so wait until that cleanup has run.
  window.setTimeout(() => opener?.focus(), 0);
}

function buttonShown(button: HTMLButtonElement | null): boolean {
  return Boolean(button && button.getClientRects().length > 0);
}

export function AssetSearchButton() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const open = useSyncExternalStore(subscribeDialog, () => dialogOpen, () => false);

  useEffect(() => {
    const platform = navigator.platform || "";
    const apple = /Mac|iPhone|iPad/.test(platform) || navigator.userAgent.includes("Mac");
    if (hintRef.current) {
      hintRef.current.textContent = apple ? "⌘K" : "Ctrl K";
    }
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-md border border-gray-alpha-400 bg-background-100 px-0 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none min-[1024px]:px-3"
      aria-keyshortcuts="Control+K Meta+K"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => showDialog(buttonRef.current)}
    >
      <Search className="size-4" aria-hidden="true" />
      <span className="sr-only min-[1024px]:hidden">Search</span>
      <span className="hidden text-label-13 min-[1024px]:inline">Search</span>
      <span ref={hintRef} aria-hidden="true" className="hidden text-label-12 text-gray-900 min-[1024px]:inline">
        Ctrl K
      </span>
    </button>
  );
}

export function AssetSearchDialogHost() {
  const open = useSyncExternalStore(subscribeDialog, () => dialogOpen, () => false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") {
        return;
      }
      event.preventDefault();
      const buttons = [...document.querySelectorAll<HTMLButtonElement>("[aria-label='Search']")];
      showDialog(buttons.find((button) => buttonShown(button)) ?? null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) {
    return null;
  }
  return createPortal(<AssetSearchDialog onClose={hideDialog} returnFocus={opener} />, document.body);
}
