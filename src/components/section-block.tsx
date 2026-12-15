import type { ReactNode } from "react";
import { ShareKit } from "@/components/share-kit";
import { Card, type CardProps } from "@/components/ui/card";

export function SectionBlock({
  headerRight,
  actions,
  share,
  ...props
}: CardProps & {
  headerRight?: ReactNode;
  share?: { url: string; title: string; citation?: string };
}) {
  const kit = share ? <ShareKit url={share.url} title={share.title} citation={share.citation} /> : null;
  const slot = actions ?? headerRight;
  const combined = kit ? (
    <div className="flex max-w-full flex-wrap items-center gap-2">
      {slot}
      {kit}
    </div>
  ) : (
    slot
  );
  return <Card {...props} actions={combined} />;
}
