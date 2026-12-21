import { operatorMetadata, OperatorPowerCutsPage } from "@/lib/power-cuts/operator-page";
import { operatorPageBySlug } from "@/lib/power-cuts/operators";

export const dynamic = "force-static";
export const revalidate = 300;

const found = operatorPageBySlug("northern-powergrid");
if (!found) {
  throw new Error("Northern Powergrid page is missing");
}
const page = found;

export const metadata = operatorMetadata(page);

export default function NorthernPowergridPowerCutsPage() {
  return <OperatorPowerCutsPage page={page} />;
}
