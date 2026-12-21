import { operatorOpenGraphImage } from "@/lib/power-cuts/operator-og";
import { operatorPageBySlug } from "@/lib/power-cuts/operators";

export const revalidate = 300;
export const alt = "National Grid Electricity Distribution power cuts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const page = operatorPageBySlug("national-grid-electricity-distribution");

export default async function NgedOpenGraphImage() {
  if (!page) {
    throw new Error("National Grid Electricity Distribution page is missing");
  }
  return operatorOpenGraphImage(page);
}
