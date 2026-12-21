import { operatorOpenGraphImage } from "@/lib/power-cuts/operator-og";
import { operatorPageBySlug } from "@/lib/power-cuts/operators";

export const revalidate = 300;
export const alt = "Northern Powergrid power cuts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const page = operatorPageBySlug("northern-powergrid");

export default async function NorthernPowergridOpenGraphImage() {
  if (!page) {
    throw new Error("Northern Powergrid page is missing");
  }
  return operatorOpenGraphImage(page);
}
