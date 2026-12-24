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
