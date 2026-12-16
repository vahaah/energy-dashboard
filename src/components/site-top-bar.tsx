"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AssetSearchButton, AssetSearchDialogHost } from "@/components/asset-search";
import { GridMark } from "@/components/grid-mark";
import { SiteMobileMenu } from "@/components/site-mobile-menu";
import { ConnectedSitePrimaryNav } from "@/components/site-primary-nav";
import { CARD_PAD_X } from "@/components/ui/card";
import { hereLabel } from "@/lib/site-nav";

const CONTROL_CLASS =
  "inline-flex h-11 min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-gray-alpha-400 bg-background-100 px-3 text-label-13 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export function SiteTopBar({
  idPrefix,
  section,
  trailing,
  footer,
  skipHref = "#content",
  skipLabel = "Skip to content",
}: {
  idPrefix: string;
  section?: string;
  trailing?: ReactNode;
  footer?: ReactNode;
  skipHref?: string;
  skipLabel?: string;
}) {
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname() || "/";
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const here = hereLabel(pathname, section);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) {
      return;
    }
    const write = () => {
      document.documentElement.style.setProperty("--site-header-height", `${header.getBoundingClientRect().height}px`);
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setMenuPath(null);
    if (restoreFocus) {
      menuButtonRef.current?.focus();
    }
  }, []);

  return (
    <header ref={headerRef} className="sticky top-0 z-20 border-b border-gray-alpha-400 bg-background-100">
      <a
        href={skipHref}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-30 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:border focus:border-gray-alpha-400 focus:bg-background-100 focus:px-3 focus:py-2"
      >
        {skipLabel}
      </a>
      <div className={`mx-auto max-w-[1200px] ${CARD_PAD_X}`}>
        <div className="flex h-16 flex-nowrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Link href="/" className="flex h-11 shrink-0 items-center gap-2 rounded-sm text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none">
              <GridMark />
              <span className="text-heading-16">Grid</span>
            </Link>
            {here ? (
              <p className="min-w-0 truncate text-label-13 text-gray-900 min-[800px]:hidden">{here}</p>
            ) : null}
          </div>
          <div className="hidden min-w-0 flex-1 min-[800px]:block">
            <ConnectedSitePrimaryNav idPrefix={`${idPrefix}-desktop`} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <AssetSearchButton />
            {trailing}
            <button
              ref={menuButtonRef}
              type="button"
              data-site-menu-toggle
              className={`${CONTROL_CLASS} min-[800px]:hidden`}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuPath((current) => (current === pathname ? null : pathname))}
            >
              <Menu className="size-4" aria-hidden="true" />
              Menu
            </button>
          </div>
        </div>
      </div>
      {footer}
      <AssetSearchDialogHost />
      <SiteMobileMenu open={menuOpen} pathname={pathname} onClose={closeMenu} />
    </header>
  );
}
