/**
 * Parse a user-supplied API key pool.
 *
 * Keys may be separated by newlines, commas, semicolons, pipes, or any
 * whitespace (spaces/tabs). Literal "\n" / "\r" sequences are also treated
 * as separators, since keys are often pasted from places that escape
 * newlines. A leading "Bearer " prefix and surrounding quotes are stripped.
 * Empty entries are dropped and duplicates removed, order preserved.
 */
export const parseApiKeys = (input?: string | null): string[] => {
  if (!input) return [];
  const list = input
    .replace(/\bBearer\s+/gi, '')
    .split(/(?:\\[rn]|[\s,;|])+/)
    .map((k) => k.trim().replace(/^["']+|["']+$/g, '').trim())
    .filter((k) => k.length > 0);
  return Array.from(new Set(list));
};

/** Canonical stored form: one key per line. */
export const normalizeApiKeys = (input?: string | null): string =>
  parseApiKeys(input).join('\n');

/**
 * Display mask for a stored key, e.g. "AIza••••••••btM".
 * Only the first 4 and last 3 characters stay visible so the owner can
 * recognize which key is saved without exposing it on screen.
 */
export const maskApiKey = (key: string): string => {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-3)}`;
};

const REDACTED = '[API key disensor]';

/**
 * Strip anything that looks like an API key out of an error/log message
 * before it is shown to the user (toast, API response) or written to logs.
 * Removes exact known keys first, then common key shapes (Google AI Studio
 * "AIza…"/"AQ.…", router "sk-…"), Bearer tokens, key query params, and
 * previously-masked fragments such as "AIzaSy12...wxyz".
 */
export const sanitizeErrorMessage = (
  message: unknown,
  knownKeys: string[] = []
): string => {
  let text = typeof message === 'string' ? message : String(message ?? '');
  const exact = [...knownKeys].filter((k) => k && k.length >= 6)
    .sort((a, b) => b.length - a.length);
  for (const key of exact) {
    text = text.split(key).join(REDACTED);
  }
  return text
    .replace(/\bBearer\s+\S+/gi, `Bearer ${REDACTED}`)
    .replace(/AIza[0-9A-Za-z_-]{8,}/g, REDACTED)
    .replace(/\bAQ\.[0-9A-Za-z_-]{8,}/g, REDACTED)
    .replace(/\bsk-[0-9A-Za-z_-]{8,}/g, REDACTED)
    .replace(/([?&](?:key|api_key|apikey)=)[^&\s"'\[\]]+/gi, `$1${REDACTED}`)
    .replace(/(x-goog-api-key["']?\s*[:=]\s*["']?)[^\s"',}]+/gi, `$1${REDACTED}`)
    .replace(/\b[A-Za-z0-9_-]{6,}\.\.\.[A-Za-z0-9_-]{3,}\b/g, REDACTED);
};
