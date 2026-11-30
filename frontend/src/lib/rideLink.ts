// A UUID is 128 bits: 22 base64url characters rather than 36 of hyphenated hex.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CODE = /^[A-Za-z0-9_-]{22}$/;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(code: string): Uint8Array | null {
  const padded = code.replace(/-/g, "+").replace(/_/g, "/").padEnd(24, "=");
  try {
    const binary = atob(padded);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

export function rideCode(id: string): string {
  if (!UUID.test(id)) return id;
  const hex = id.replace(/-/g, "");
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return toBase64Url(bytes);
}

export function rideId(code: string): string | null {
  if (!CODE.test(code)) return null;
  const bytes = fromBase64Url(code);
  if (!bytes || bytes.length !== 16) return null;
  const hex = [...bytes]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const id = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
  return UUID.test(id) ? id : null;
}

export const rideHref = (id: string) => `/rides/${rideCode(id)}`;
