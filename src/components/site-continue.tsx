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
    <p className="text-copy-14 text-gray-900">
      Next:{" "}
      <Link
        href={next.href}
        className="inline-flex min-h-11 items-center text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
      >
        {next.label}
      </Link>
    </p>
  );
}
