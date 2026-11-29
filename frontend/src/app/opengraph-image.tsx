import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const alt = "Rice Carpool — owl ride with you";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) =>
  readFileSync(join(process.cwd(), "src/app", file));

const regular = font("SchibstedGrotesk-Regular.ttf");
const extraBold = font("SchibstedGrotesk-ExtraBold.ttf");

const BG = "#f8f8f5";
const INK = "#14171a";
const MUTED = "#52585f";
const BRAND = "#1f5d4c";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        background: BG,
        padding: 96,
        fontFamily: "Schibsted Grotesk",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 84,
          fontWeight: 800,
          letterSpacing: "-0.035em",
          color: INK,
        }}
      >
        rice<span style={{ color: BRAND }}>carpool</span>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 28,
          fontSize: 48,
          color: MUTED,
        }}
      >
        Owl ride with you.
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Schibsted Grotesk",
          data: regular,
          weight: 400,
          style: "normal",
        },
        {
          name: "Schibsted Grotesk",
          data: extraBold,
          weight: 800,
          style: "normal",
        },
      ],
    },
  );
}
