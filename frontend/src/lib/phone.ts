/**
 * Display helpers only. Numbers are stored exactly as the person typed them —
 * the API accepts any non-blank string up to 32 characters, and normalising
 * here would destroy a leading `+` or an extension that the owner needs.
 *
 * Formatting is deliberately North-American-only rather than a full E.164
 * library: everyone on this board is travelling to one of two Houston
 * airports. Anything that is not plainly a NANP number is shown as written.
 */

/** `+1 (713) 555-0123`, `713-555-0123`, `7135550123` — but nothing with an extension or another country code. */
const NANP = /^\+?1?[\s().-]*(\d{3})[\s().-]*(\d{3})[\s().-]*(\d{4})$/;

/** Grouped for reading when it is clearly a NANP number, else left as typed. */
export function formatPhone(value: string): string {
  const match = value.trim().match(NANP);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : value.trim();
}

/** Digits and separators, with an optional leading `+`: nothing a dialler would choke on. */
const DIALABLE = /^\+?[\d\s().-]+$/;

/**
 * A dialable href, or null when the value is not a number a dialler can take —
 * `713-555-0123 ext 4` has no unambiguous URI, and a tel: link that drops the
 * extension dials the wrong person. Callers render those as plain text.
 */
export function telHref(value: string): string | null {
  const trimmed = value.trim();
  const match = trimmed.match(NANP);
  if (match) return `tel:+1${match[1]}${match[2]}${match[3]}`;
  if (!DIALABLE.test(trimmed)) return null;
  return `tel:${trimmed.replace(/[\s().-]/g, "")}`;
}
