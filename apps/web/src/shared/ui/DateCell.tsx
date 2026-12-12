import { formatAbsolute, formatRelative } from '../lib/dates';

/**
 * Table date cell: relative text ("3h ago") with the absolute timestamp on
 * hover and in the datetime attribute. Renders a plain dash when absent.
 */
export function DateCell({ value }: { value: string | null }) {
  if (!value) return <>—</>;
  return (
    <time dateTime={value} title={formatAbsolute(value)}>
      {formatRelative(value)}
    </time>
  );
}
