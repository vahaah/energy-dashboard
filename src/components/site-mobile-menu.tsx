"use client";

import { useEffect, useRef } from "react";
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
    const onPointer = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || dialog.contains(target)) {
        return;
      }
      if (target instanceof Element && target.closest("[data-site-menu-toggle]")) {
        return;
      }
      onCloseRef.current(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    dialog.querySelector<HTMLElement>("a[href]")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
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
      aria-label="Site menu"
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-30 overflow-y-auto border-t border-gray-alpha-400 bg-background-100"
      style={{ top: "var(--site-header-height, 4rem)" }}
    >
      <nav aria-label="Primary" className="mx-auto grid w-full max-w-[1200px] gap-x-8 px-[var(--card-pad)] pt-2 pb-8 sm:grid-cols-2">
        {sections.map((section) => (
          <section key={section.id} aria-labelledby={`site-menu-${section.id}`}>
            <p id={`site-menu-${section.id}`} className="mt-6 mb-1 text-xs font-medium tracking-wide text-gray-900 uppercase">
              {section.shortLabel}
            </p>
            {section.label === section.shortLabel ? null : (
              <p className="mb-1 text-xs text-gray-900">{section.label}</p>
            )}
            <ul>
              {section.items.map((item) => {
                const itemCurrent = item.href === current;
                return (
                  <li key={item.href}>
                    {item.dividerBefore ? (
                      <p className="mt-3 mb-1 pl-4 text-xs font-medium tracking-wide text-gray-900 uppercase">
                        {item.dividerBefore}
                      </p>
                    ) : null}
                    <Link
                      href={item.href}
                      aria-current={itemCurrent ? "page" : undefined}
                      className={`flex min-h-11 items-center border-l-2 text-[15px] text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none sm:text-base ${
                        item.dividerBefore ? "pr-3 pl-4" : "px-3"
                      } ${itemCurrent ? "border-gray-1000 font-medium" : "border-transparent"}`}
                      onClick={() => onClose(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
    </div>,
    document.body,
  );
}
