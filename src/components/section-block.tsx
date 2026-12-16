import type { ReactNode } from "react";
import { ShareKit } from "@/components/share-kit";
import { Card, type CardProps } from "@/components/ui/card";

export function SectionBlock({
  headerRight,
  actions,
  share,
  children,
  ...props
}: CardProps & {
  headerRight?: ReactNode;
  share?: { url: string; title: string; citation?: string };
}) {
  return (
    <Card {...props} actions={actions ?? headerRight}>
      {share ? (
        <div className="mb-4 max-w-full">
          <ShareKit url={share.url} title={share.title} citation={share.citation} />
        </div>
      ) : null}
      {children}
    </Card>
  );
}
