import type { ReactNode } from 'react';
import './DataTable.css';

/**
 * Thin wrapper that puts a table in a horizontally scrolling container so wide
 * content never forces the page to scroll sideways.
 */
export function TableScroll({ children }: { children: ReactNode }) {
  return <div className="table-scroll">{children}</div>;
}

export interface DataTableColumn<T> {
  header: string;
  render: (row: T) => ReactNode;
  /** Marks the actions cell: full-width buttons in stacked (mobile) mode. */
  isActions?: boolean;
}

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Row to visually highlight (e.g. a ?key= deep link). */
  highlightKey?: string | null;
};

/**
 * Shared list table. Desktop: a regular table in a scroll container. ≤768px:
 * each row becomes a stacked card — the header cells disappear and every cell
 * shows its column label (from data-label) beside the value.
 */
export function DataTable<T>({ columns, rows, rowKey, highlightKey }: DataTableProps<T>) {
  return (
    <TableScroll>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = rowKey(row);
            return (
              <tr
                key={key}
                className={
                  highlightKey === key ? 'data-table__row--highlight' : undefined
                }
              >
                {columns.map((column) => (
                  <td
                    key={column.header}
                    data-label={column.header}
                    className={
                      column.isActions ? 'data-table__cell--actions' : undefined
                    }
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}
