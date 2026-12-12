/** Date formatting shared by the list pages: relative at a glance, absolute on demand. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Full local date + time, for titles/tooltips. '—' when absent. */
export function formatAbsolute(value: string | null): string {
  return value ? new Date(value).toLocaleString() : '—';
}

/**
 * Compact relative phrasing for recent moments ("12m ago", "3h ago"), falling
 * back to the local date once it is more than a week old.
 */
export function formatRelative(value: string | null, now: Date = new Date()): string {
  if (!value) return '—';
  const then = new Date(value);
  const diff = now.getTime() - then.getTime();
  if (Number.isNaN(diff)) return '—';
  if (diff < MINUTE) return 'just now';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  return then.toLocaleDateString();
}
