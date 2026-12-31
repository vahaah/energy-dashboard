"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Holds a fixed-height slot and mounts children when the slot nears the
 * viewport. Server HTML keeps the reserved height so CLS stays 0. Headline
 * figures stay outside this wrapper.
 */
export function LazyMount({
  children,
  className,
  rootMargin = "80px",
}: {
  children: ReactNode;
  className: string;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      return;
    }
    const node = ref.current;
    if (!node) {
      return;
    }

    if (typeof IntersectionObserver !== "function") {
      const fallback = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(fallback);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin, visible]);

  return (
    <div ref={ref} className={`${className} w-full`}>
      {visible ? children : <Skeleton className={`${className} w-full`} />}
    </div>
  );
}
