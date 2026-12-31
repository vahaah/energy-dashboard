"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

const EnergyTransitionInner = dynamic(
  () => import("@/components/energy-transition").then((mod) => mod.EnergyTransition),
  { loading: () => <div className="h-40 w-full" aria-hidden="true" /> }
);

export function EnergyTransition(props: ComponentProps<typeof EnergyTransitionInner>) {
  return <EnergyTransitionInner {...props} />;
}
