"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  adjacentTabStop,
  matchingNavHref,
  menuKeyMotion,
  overlayMenuBox,
  visibleHeaderNav,
  visibleNavHrefs,
  type SiteNavMenuItem,
} from "@/lib/site-nav";

const LINK_CLASS =
  "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm text-label-13 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

const TABBABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function headerTabStops(trigger: HTMLElement): HTMLElement[] {
  return [...trigger.ownerDocument.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter((node) => {
    if (node.closest('[role="menu"]')) {
      return false;
    }
    if (node.tabIndex < 0) {
      return false;
    }
    return node.getClientRects().length > 0;
  });
}

export function SitePrimaryNav({
  pathname,
  idPrefix,
  className = "",
}: {
  pathname: string;
  idPrefix: string;
  className?: string;
}) {
  const items = visibleHeaderNav();
  const hrefs = visibleNavHrefs();
  const currentHref = matchingNavHref(pathname, hrefs);
  const [openState, setOpenState] = useState<{ id: string; path: string } | null>(null);
  const openId = openState?.path === pathname ? openState.id : null;

  return (
    <nav aria-label="Primary" className={`flex flex-nowrap items-center gap-x-3 xl:gap-x-4 ${className}`.trim()}>
      {items.map((item) => {
        switch (item.kind) {
          case "link": {
            const current = item.href === currentHref;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`${LINK_CLASS} ${
                  current
                    ? "font-medium text-gray-1000 underline decoration-gray-alpha-400 underline-offset-4"
                    : "text-gray-900 hover:text-gray-1000"
                }`}
              >
                {item.label}
              </Link>
            );
          }
          case "menu":
            return (
              <SiteNavMenu
                key={item.id}
                label={item.label}
                menuLabel={item.menuLabel}
                items={item.items}
                currentHref={currentHref}
                menuId={`${idPrefix}-${item.id}`}
                open={openId === item.id}
                onOpen={() => setOpenState({ id: item.id, path: pathname })}
                onClose={() => setOpenState((current) => (current?.id === item.id ? null : current))}
              />
            );
          default: {
            const exhaustive: never = item;
            return exhaustive;
          }
        }
      })}
    </nav>
  );
}

export function ConnectedSitePrimaryNav({
  idPrefix,
  className = "",
}: {
  idPrefix: string;
  className?: string;
}) {
  const pathname = usePathname() || "/";
  return <SitePrimaryNav pathname={pathname} idPrefix={idPrefix} className={className} />;
}

function SiteNavMenu({
  label,
  menuLabel,
  items,
  currentHref,
  menuId,
  open,
  onOpen,
  onClose,
}: {
  label: string;
  menuLabel: string;
  items: SiteNavMenuItem[];
  currentHref: string | null;
  menuId: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const reactId = useId();
  const id = menuId || reactId;
  const [index, setIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const current = items.some((item) => item.href === currentHref);

  useEffect(() => {
    if (!open) {
      return;
    }
    itemRefs.current[index]?.focus();
  }, [open, index]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && menuRef.current?.contains(target)) {
        return;
      }
      onClose();
    };
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open, onClose]);

  function bindMenu(node: HTMLDivElement | null) {
    menuRef.current = node;
    if (!node) {
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }
    const box = overlayMenuBox({
      trigger: { top: rect.top, bottom: rect.bottom, left: rect.left },
      menuWidth: node.offsetWidth,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });
    node.style.top = box.top === null ? "auto" : `${box.top}px`;
    node.style.bottom = box.bottom === null ? "auto" : `${box.bottom}px`;
    node.style.left = `${box.left}px`;
    node.style.maxHeight = `${box.maxHeight}px`;
    node.style.visibility = "visible";
  }

  function onMenuKeyDown(event: ReactKeyboardEvent, target: "button" | "item") {
    if (event.key === "Tab" && open) {
      event.preventDefault();
      const trigger = buttonRef.current;
      onClose();
      if (trigger) {
        const next = adjacentTabStop(headerTabStops(trigger), trigger, event.shiftKey);
        (next ?? trigger).focus();
      }
      return;
    }
    if (applyKey(event.key, target) && event.key !== "Tab") {
      event.preventDefault();
    }
  }

  function applyKey(key: string, target: "button" | "item") {
    const motion = menuKeyMotion({ key, open, index, length: items.length, target });
    switch (motion.type) {
      case "open":
        setIndex(motion.index);
        onOpen();
        break;
      case "close":
        onClose();
        if (motion.restore) {
          buttonRef.current?.focus();
        }
        break;
      case "move":
        setIndex(motion.index);
        break;
      case "none":
        break;
      default: {
        const exhaustive: never = motion;
        return exhaustive;
      }
    }
    return motion.type !== "none";
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-current={current ? "page" : undefined}
        className={`${LINK_CLASS} ${
          current
            ? "font-medium text-gray-1000 underline decoration-2 decoration-gray-1000 underline-offset-[6px]"
            : "text-gray-900 hover:text-gray-1000"
        }`}
        onClick={() => (open ? onClose() : onOpen())}
        onKeyDown={(event) => onMenuKeyDown(event, "button")}
      >
        {label}
        <ChevronDown className={`size-3.5 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <NavMenuPanel
          id={id}
          label={menuLabel}
          items={items}
          currentHref={currentHref}
          index={index}
          menuRef={bindMenu}
          itemRefs={itemRefs}
          onClose={onClose}
          onKeyDown={onMenuKeyDown}
        />
      ) : null}
    </div>
  );
}

function NavMenuPanel({
  id,
  label,
  items,
  currentHref,
  index,
  menuRef,
  itemRefs,
  onClose,
  onKeyDown,
}: {
  id: string;
  label: string;
  items: SiteNavMenuItem[];
  currentHref: string | null;
  index: number;
  menuRef: (node: HTMLDivElement | null) => void;
  itemRefs: { current: Array<HTMLAnchorElement | null> };
  onClose: () => void;
  onKeyDown: (event: ReactKeyboardEvent, target: "button" | "item") => void;
}) {
  const panel = (
    <div
      ref={menuRef}
      id={id}
      role="menu"
      aria-label={label}
      className="fixed z-30 min-w-48 max-w-[calc(100vw-16px)] overflow-y-auto rounded-lg border border-gray-alpha-400 bg-background-100 py-2"
      style={{ visibility: "hidden" }}
    >
      <p className="px-3 pt-1 pb-1 text-xs font-medium text-gray-900">{label}</p>
      {items.map((item, itemIndex) => {
        const itemCurrent = item.href === currentHref;
        return (
          <div key={item.id}>
            {item.dividerBefore ? (
              <p className="pt-3 pr-3 pb-1 pl-6 text-xs font-medium tracking-wide text-gray-900 uppercase">
                {item.dividerBefore}
              </p>
            ) : null}
            <Link
              href={item.href}
              role="menuitem"
              ref={(node) => {
                itemRefs.current[itemIndex] = node;
              }}
              aria-current={itemCurrent ? "page" : undefined}
              tabIndex={itemIndex === index ? 0 : -1}
              className={`flex min-h-11 items-center border-l-2 text-[15px] break-words text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none ${
                item.dividerBefore ? "pr-3 pl-6" : "px-3"
              } ${itemCurrent ? "border-gray-1000 font-medium" : "border-transparent"}`}
              onClick={onClose}
              onKeyDown={(event) => onKeyDown(event, "item")}
            >
              {item.label}
            </Link>
          </div>
        );
      })}
    </div>
  );
  if (typeof document === "undefined") {
    return panel;
  }
  return createPortal(panel, document.body);
}
