"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { matchingNavHref, visibleSections } from "@/lib/site-nav";

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function tabbable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((node) => {
    if (node.tabIndex < 0) {
      return false;
    }
    return node.getClientRects().length > 0;
  });
}

function holdStill(header: HTMLElement, dialog: HTMLElement): () => void {
  const html = document.documentElement;
  const body = document.body;
  const previousHtml = html.style.overflow;
  const previousBody = body.style.overflow;
  html.style.overflow = "hidden";
  body.style.overflow = "hidden";
  const inerted: HTMLElement[] = [];
  const mark = (element: HTMLElement) => {
    if (element.hasAttribute("inert") || element === dialog || dialog.contains(element)) {
      return;
    }
    element.setAttribute("inert", "");
    inerted.push(element);
  };
  let node: HTMLElement | null = header;
  while (node && node.parentElement) {
    const parent: HTMLElement = node.parentElement;
    for (const sibling of parent.children) {
      if (sibling !== node && sibling instanceof HTMLElement) {
        mark(sibling);
      }
    }
    if (parent === body) {
      break;
    }
    node = parent;
  }
  return () => {
    html.style.overflow = previousHtml;
    body.style.overflow = previousBody;
    for (const element of inerted) {
      element.removeAttribute("inert");
    }
  };
}

export function SiteMobileMenu({
  open,
  pathname,
  onClose,
}: {
  open: boolean;
  pathname: string;
  onClose: (restoreFocus: boolean) => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const sections = visibleSections();
  const current = matchingNavHref(
    pathname,
    sections.flatMap((section) => section.items.map((item) => item.href)),
  );

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const dialog = dialogRef.current;
    const headerEl = document.querySelector("header");
    if (!dialog || !(headerEl instanceof HTMLElement)) {
      return;
    }
    const release = holdStill(headerEl, dialog);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current(true);
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const nodes = tabbable(dialog);
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) {
        return;
      }
      const active = document.activeElement;
      if (!(active instanceof Node) || !dialog.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const close = dialog.querySelector<HTMLElement>("[data-menu-close]");
    (close ?? tabbable(dialog)[0])?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      release();
    };
  }, [open]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={dialogRef}
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 z-30 overflow-y-auto border-t border-gray-alpha-400 bg-background-100"
      style={{ top: "var(--site-header-height, 4rem)" }}
    >
      <div className="mx-auto w-full max-w-[1200px] px-[var(--card-pad)] pt-4 pb-8">
        <div className="flex items-center justify-between gap-3">
          <p id={titleId} className="text-heading-16 text-gray-1000">
            Site menu
          </p>
          <button
            type="button"
            data-menu-close
            className="inline-flex min-h-11 items-center rounded-md border border-gray-alpha-400 bg-background-100 px-3 text-label-13 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
            onClick={() => onClose(true)}
          >
            Close
          </button>
        </div>
        <nav aria-label="Primary" className="mt-2">
          {sections.map((section) => (
            <div key={section.id} className="border-t border-gray-alpha-400 py-2">
              <p id={`site-menu-${section.id}`} className="px-1 pt-2 text-label-12 text-gray-900">
                {section.label}
              </p>
              <ul aria-labelledby={`site-menu-${section.id}`}>
                {section.items.map((item) => {
                  const itemCurrent = item.href === current;
                  return (
                    <li key={item.href}>
                      {item.dividerBefore ? (
                        <p className="px-1 pt-3 text-label-12 text-gray-900">{item.dividerBefore}</p>
                      ) : null}
                      <Link
                        href={item.href}
                        aria-current={itemCurrent ? "page" : undefined}
                        className={`flex min-h-11 items-center rounded-sm px-1 text-label-13 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none ${
                          itemCurrent
                            ? "font-medium text-gray-1000 underline decoration-gray-alpha-400 underline-offset-4"
                            : "text-gray-900 hover:text-gray-1000"
                        }`}
                        onClick={() => onClose(false)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </div>,
    document.body,
  );
}
