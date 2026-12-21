import { operatorOpenGraphImage } from "@/lib/power-cuts/operator-og";
import { operatorPageBySlug } from "@/lib/power-cuts/operators";

export const revalidate = 300;
export const alt = "UK Power Networks power cuts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const page = operatorPageBySlug("uk-power-networks");

export default async function UkPowerNetworksOpenGraphImage() {
  if (!page) {
    throw new Error("UK Power Networks page is missing");
  }
  return operatorOpenGraphImage(page);
}
