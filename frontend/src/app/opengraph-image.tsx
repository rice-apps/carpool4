import { ImageResponse } from "next/og";

import { OG_SIZE, ogFonts, ogTaglineCard } from "@/lib/og";

export const alt = "Rice Carpool — owl ride with you";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(ogTaglineCard(), { ...OG_SIZE, fonts: ogFonts });
}
