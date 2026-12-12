import './Skeleton.css';

type TableSkeletonProps = {
  /** Screen-reader announcement, e.g. "Loading approvals…". */
  label: string;
  rows?: number;
};

/**
 * Loading placeholder for list pages: shimmering bars in the table's shape.
 * The label is visually hidden but announced (and queryable in tests).
 */
export function TableSkeleton({ label, rows = 5 }: TableSkeletonProps) {
  return (
    <div className="skeleton-table" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton-table__bar skeleton-table__bar--head" aria-hidden="true" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-table__bar" aria-hidden="true" />
      ))}
    </div>
  );
}

type CardSkeletonProps = {
  label: string;
};

/** Loading placeholder for a small card/stat block. */
export function CardSkeleton({ label }: CardSkeletonProps) {
  return (
    <div className="skeleton-card" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton-table__bar skeleton-table__bar--short" aria-hidden="true" />
      <div className="skeleton-table__bar" aria-hidden="true" />
    </div>
  );
}
