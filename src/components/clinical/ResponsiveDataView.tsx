import type { ReactNode } from 'react';

export interface DataColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
}

interface ResponsiveDataViewProps<T> {
  data: T[];
  columns: DataColumn<T>[];
  getRowKey: (row: T) => string | number;
  renderMobileCard: (row: T) => ReactNode;
  emptyState: ReactNode;
}

export function ResponsiveDataView<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  emptyState,
}: ResponsiveDataViewProps<T>) {
  if (data.length === 0) {
    return <>{emptyState}</>;
  }

  return (
    <>
      {/* Mobile Compact Cards */}
      <div className="space-y-2.5 md:hidden">
        {data.map((row) => (
          <div
            key={getRowKey(row)}
            className="bg-surface border border-hairline rounded-[20px] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden"
          >
            {renderMobileCard(row)}
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-surface border border-hairline rounded-[20px] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-recessed/70">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted ${col.className ?? ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
              {data.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="hover:bg-recessed/50 transition-colors duration-150"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-sm text-ink-secondary leading-relaxed align-top ${col.className ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
