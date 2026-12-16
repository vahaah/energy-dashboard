import Link from "next/link";
import { continueTarget } from "@/lib/site-nav";

export function SiteContinue({ path }: { path: string | null }) {
  if (!path) {
    return null;
  }
  const next = continueTarget(path);
  if (!next) {
    return null;
  }
  return (
    <Link
      href={next.href}
      className="flex h-12 w-full items-center rounded-md border border-gray-alpha-400 px-3 text-copy-14 text-gray-1000 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
    >
      {`Next: ${next.label} →`}
    </Link>
  );
}
