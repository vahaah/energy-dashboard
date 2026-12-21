import { operatorMetadata, OperatorPowerCutsPage } from "@/lib/power-cuts/operator-page";
import { operatorPageBySlug } from "@/lib/power-cuts/operators";

export const dynamic = "force-static";
export const revalidate = 300;

const found = operatorPageBySlug("national-grid-electricity-distribution");
if (!found) {
  throw new Error("National Grid Electricity Distribution page is missing");
}
const page = found;

export const metadata = operatorMetadata(page);

export default function NgedPowerCutsPage() {
  return <OperatorPowerCutsPage page={page} />;
}
