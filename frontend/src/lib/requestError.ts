import { Code, ConnectError } from "@connectrpc/connect";

export function isUnimplemented(error: unknown): boolean {
  return ConnectError.from(error).code === Code.Unimplemented;
}

/**
 * A ride that does not exist arrives as a NotFound error, not as an empty
 * success, so a caller must separate it from a genuine load failure.
 */
export function isNotFound(error: unknown): boolean {
  return ConnectError.from(error).code === Code.NotFound;
}

/*
 * Failures that will fail again in exactly the same way: the request was
 * understood and refused, or asked for something that is not there.
 */
const PERMANENT = new Set<Code>([
  Code.InvalidArgument,
  Code.NotFound,
  Code.AlreadyExists,
  Code.PermissionDenied,
  Code.Unauthenticated,
  Code.FailedPrecondition,
  Code.OutOfRange,
  Code.Unimplemented,
]);

/**
 * Whether retrying is pointless: a deterministic failure costs the backoff
 * plus a second round trip and cannot change the answer.
 */
export function isPermanent(error: unknown): boolean {
  return PERMANENT.has(ConnectError.from(error).code);
}

/*
 * The codes the API uses to say "what you asked for isn't allowed". Those
 * messages are written to be read by the person who asked. Every other code is
 * machinery — a transport fault, a bug, a dead service — and its text is for a
 * log, not a form.
 */
const SPEAKABLE = new Set<Code>([
  Code.InvalidArgument,
  Code.FailedPrecondition,
  Code.AlreadyExists,
  Code.OutOfRange,
]);

function asSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const opened = trimmed[0].toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(opened) ? opened : `${opened}.`;
}

/**
 * The one way a failure becomes words on screen. Never pass `cause.message`
 * as the fallback: ConnectError prefixes it with the code, as in
 * `[invalid_argument] departure time must be in the future`. `rawMessage` is
 * the part written for a person.
 */
export function requestErrorMessage(
  error: unknown,
  operation: string,
  fallback: string,
): string {
  const connect = ConnectError.from(error);
  if (connect.code === Code.Unimplemented)
    return `${operation} isn’t available yet.`;
  if (SPEAKABLE.has(connect.code)) {
    const spoken = asSentence(connect.rawMessage);
    if (spoken) return spoken;
  }
  return fallback;
}
