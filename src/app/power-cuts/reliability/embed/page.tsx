import type { Metadata } from "next";
import Link from "next/link";
import { ReliabilityBoard } from "@/components/power-cuts/reliability-board";
import { OFGEM_CI_CML_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { RELIABILITY_PATH } from "@/lib/power-cuts/reliability";

export const dynamic = "force-static";
export const revalidate = 86_400;

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: "Power cut reliability by network",
};

export default function ReliabilityEmbed() {
  const data = loadOfgemCiCml();
  return (
    <main className="bg-background-100 p-4 text-gray-1000">
      <h1 className="text-heading-16">Power cut reliability by network</h1>
      {data ? <ReliabilityBoard data={data} embedded /> : <p>Not yet available.</p>}
      <p className="mt-4 text-copy-14 text-gray-900">
        {OFGEM_CI_CML_ATTRIBUTION}{" "}
        <a href={OGL_V3_LICENCE_URL} className="text-blue-700 underline-offset-2 hover:underline">
          Open Government Licence v3.0
        </a>
        .{" "}
        <Link href={RELIABILITY_PATH} className="text-blue-700 underline-offset-2 hover:underline">
          Full league on Grid
        </Link>
      </p>
    </main>
  );
}
