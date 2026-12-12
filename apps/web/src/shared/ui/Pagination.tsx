import './Pagination.css';

type PaginationProps = {
  page: number;
  pageSize: number;
  /** Total row count from the list meta; null while unknown. */
  total: number | null;
  onPageChange: (page: number) => void;
};

/** Prev/next pager with a row-count summary, shared by every list page. */
export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  if (total === null || total <= 0) return null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination__summary">
        Page {page} of {pageCount} · {total} {total === 1 ? 'item' : 'items'}
      </span>
      <div className="pagination__controls">
        <button
          type="button"
          className="btn btn--small"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn--small"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
