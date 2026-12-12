const SENSITIVE_KEY = /token|secret|password|authorization/i;
const REDACTED = '[REDACTED]';

/**
 * Returns a deep copy of the input with any field whose name matches
 * /token|secret|password|authorization/i replaced by '[REDACTED]'.
 * Use before passing any object to a logger. Does not mutate the input.
 */
export function redact<T>(value: T, seen = new WeakSet<object>()): T {
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, seen)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    // Guard against circular references.
    if (seen.has(value as object)) {
      return value;
    }
    seen.add(value as object);
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(val, seen);
    }
    return out as T;
  }
  return value;
}
