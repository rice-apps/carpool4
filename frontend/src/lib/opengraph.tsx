import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ReactElement } from "react";

import { ImageResponse } from "next/og";

export const OPENGRAPH_SIZE = { width: 1200, height: 630 };

const INK = "#000f1d";
const NAVY = "#002140";
const MUTED = "#44515d";
/* The brand blue as is: these images only carry the logo and the route. */
const BRAND_BLUE = "#38a6e7";

const PADDING = 96;
const WIDTH = OPENGRAPH_SIZE.width - PADDING * 2;
const ARROW_GAP = 24;

// A literal segment keeps Turbopack from tracing the whole project.
const asset = (path: string) =>
  readFileSync(join(process.cwd(), "src", path));

const ARROW = `data:image/svg+xml;base64,${asset("app/icon.svg").toString("base64")}`;

const fonts = ([400, 500, 700] as const).map((weight) => ({
  name: "Roboto",
  data: asset(`fonts/Roboto-${weight}.woff`),
  weight,
  style: "normal" as const,
}));

export function opengraphImage(card: ReactElement) {
  return new ImageResponse(card, { ...OPENGRAPH_SIZE, fonts });
}

const FRAME = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column" as const,
  justifyContent: "center",
  alignItems: "flex-start",
  background: "#ffffff",
  padding: PADDING,
  fontFamily: "Roboto",
};

function wordmark(fontSize: number) {
  return (
    <div
      style={{
        display: "flex",
        fontSize,
        fontWeight: 700,
        letterSpacing: "-0.02em",
        color: NAVY,
      }}
    >
      rice<span style={{ color: BRAND_BLUE, fontWeight: 400 }}>carpool</span>
    </div>
  );
}

function line(text: string, style: Record<string, unknown>) {
  return (
    <div
      style={{
        display: "flex",
        maxWidth: WIDTH,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        ...style,
      }}
    >
      {text}
    </div>
  );
}

export function taglineCard() {
  return (
    <div style={FRAME}>
      {wordmark(84)}
      {line("Owl ride with you.", {
        marginTop: 28,
        fontSize: 48,
        color: MUTED,
      })}
    </div>
  );
}

function routeSize(from: string, to: string) {
  const longest = Math.max(from.length, to.length, 1);
  const arrow = 56 + ARROW_GAP;
  return Math.max(32, Math.min(64, (WIDTH - arrow) / longest / 0.53));
}

export function rideCard(from: string, to: string, when: string) {
  const fontSize = routeSize(from, to);
  const route = { fontSize, fontWeight: 500, color: INK };
  const arrow = Math.round(fontSize * 0.875);

  return (
    <div style={FRAME}>
      {wordmark(52)}
      {line(from, { ...route, marginTop: 44 })}
      <div style={{ display: "flex", alignItems: "center", maxWidth: WIDTH }}>
        <img src={ARROW} width={arrow} height={arrow} alt="to" />
        {line(to, {
          ...route,
          marginLeft: ARROW_GAP,
          maxWidth: WIDTH - arrow - ARROW_GAP,
        })}
      </div>
      {line(when, { marginTop: 28, fontSize: 40, color: MUTED })}
    </div>
  );
}
