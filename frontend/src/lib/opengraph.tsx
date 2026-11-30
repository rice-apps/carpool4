import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ReactElement } from "react";

import { ImageResponse } from "next/og";

export const OPENGRAPH_SIZE = { width: 1200, height: 630 };

const INK = "#14171a";
const MUTED = "#52585f";
const BRAND = "#1f5d4c";

const PADDING = 96;
const WIDTH = OPENGRAPH_SIZE.width - PADDING * 2;
const ARROW_GAP = 24;

/*
 * The literal "src" is load-bearing: a fully dynamic path defeats Turbopack's
 * static analysis, which then traces the whole project into the standalone
 * server bundle. Keep a literal segment in the join.
 */
const asset = (path: string) =>
  readFileSync(join(process.cwd(), "src", path));

const ARROW = `data:image/svg+xml;base64,${asset("app/icon.svg").toString("base64")}`;

const fonts = [
  {
    name: "Schibsted Grotesk",
    data: asset("fonts/SchibstedGrotesk-Regular.ttf"),
    weight: 400 as const,
    style: "normal" as const,
  },
  {
    name: "Schibsted Grotesk",
    data: asset("fonts/SchibstedGrotesk-ExtraBold.ttf"),
    weight: 800 as const,
    style: "normal" as const,
  },
];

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
  background: "#f8f8f5",
  padding: PADDING,
  fontFamily: "Schibsted Grotesk",
};

function wordmark(fontSize: number) {
  return (
    <div
      style={{
        display: "flex",
        fontSize,
        fontWeight: 800,
        letterSpacing: "-0.035em",
        color: INK,
      }}
    >
      rice<span style={{ color: BRAND }}>carpool</span>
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
  const route = { fontSize, fontWeight: 800, color: INK };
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
