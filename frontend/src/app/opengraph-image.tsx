import { OPENGRAPH_SIZE, opengraphImage, taglineCard } from "@/lib/opengraph";

export const alt = "Rice Carpool: Owl ride with you.";
export const size = OPENGRAPH_SIZE;
export const contentType = "image/png";

export default function Image() {
  return opengraphImage(taglineCard());
}
