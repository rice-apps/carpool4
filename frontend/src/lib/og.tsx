import { readFileSync } from "node:fs";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

export const BG = "#f8f8f5";
export const INK = "#14171a";
export const MUTED = "#52585f";
export const BRAND = "#1f5d4c";

const asset = (file: string) =>
  readFileSync(join(process.cwd(), "src/app", file));

/* The favicon doubles as the route arrow, so the card and the tab icon can
   never drift apart. Satori reads SVG only through an <img> data URI. */
const ARROW = `data:image/svg+xml;base64,${asset("icon.svg").toString("base64")}`;

export const ogFonts = [
  {
    name: "Schibsted Grotesk",
    data: asset("SchibstedGrotesk-Regular.ttf"),
    weight: 400 as const,
    style: "normal" as const,
  },
  {
    name: "Schibsted Grotesk",
    data: asset("SchibstedGrotesk-ExtraBold.ttf"),
    weight: 800 as const,
    style: "normal" as const,
  },
];

/*
 * Satori has no Fragment support: a <> </> wrapper becomes an anonymous row
 * and every block inside it lands side by side. Each card therefore owns one
 * frame div with its blocks as direct children, and the frame is a shared
 * style rather than a wrapper component.
 */
const FRAME = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column" as const,
  justifyContent: "center",
  alignItems: "flex-start",
  background: BG,
  padding: 96,
  fontFamily: "Schibsted Grotesk",
};

/** Builders, not components: satori renders these once, they never mount. */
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

/** One line that must never wrap or spill out of the 1200x630 frame. */
function line(text: string, style: Record<string, unknown>) {
  return (
    <div
      style={{
        display: "flex",
        maxWidth: 1008,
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

/** The site-wide card, and the fallback whenever a ride cannot be shown. */
export function ogTaglineCard() {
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

/**
 * A ride's card. It carries only facts that stay true: scrapers cache these
 * images for a long time, so seat counts and relative days like "Tomorrow"
 * would be wrong on the card long before anyone noticed.
 */
/** Usable width inside the frame's 96px padding. */
const FRAME_W = OG_SIZE.width - 96 * 2;

/*
 * Satori cannot shrink text to fit, so the size is computed. 0.53 is the
 * average advance width per point of the ExtraBold face, measured off rendered
 * cards; it slightly over-estimates, which errs toward a smaller line. Long
 * airport names resize rather than truncate, and `line`'s ellipsis stays as a
 * backstop for anything past the floor.
 */
const AVG_ADVANCE = 0.53;

function routeSize(from: string, to: string) {
  const arrowAndGap = 56 + 24;
  const fit = (text: string, width: number) =>
    width / Math.max(text.length, 1) / AVG_ADVANCE;
  return Math.max(
    32,
    Math.min(64, fit(from, FRAME_W), fit(to, FRAME_W - arrowAndGap)),
  );
}

export function ogRideCard(from: string, to: string, when: string) {
  const fontSize = routeSize(from, to);
  const route = { fontSize, fontWeight: 800, color: INK };
  const arrow = Math.round(fontSize * 0.875);

  return (
    <div style={FRAME}>
      {wordmark(52)}
      {line(from, { ...route, marginTop: 44 })}
      <div style={{ display: "flex", alignItems: "center", maxWidth: FRAME_W }}>
        <img src={ARROW} width={arrow} height={arrow} alt="to" />
        {line(to, {
          ...route,
          marginLeft: 24,
          maxWidth: FRAME_W - arrow - 24,
        })}
      </div>
      {line(when, { marginTop: 28, fontSize: 40, color: MUTED })}
    </div>
  );
}
