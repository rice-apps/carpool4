/**
 * Numbers are stored as bare digits and grouped for display. Reading one off a
 * screen to dial it is the moment this product exists for.
 */

/** Digits only, which is what the API stores. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Grouped for reading. Anything that isn't a recognisable North American
 * number is returned untouched rather than forced into a shape it isn't.
 */
export function formatPhone(value: string): string {
  const digits = phoneDigits(value);
  const local =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length !== 10) return value.trim();
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`;
}

/** A dialable href, so a number on a phone is one tap rather than a copy. */
export function telHref(value: string): string {
  const digits = phoneDigits(value);
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `tel:+${digits}`;
  return `tel:${digits}`;
}
