'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type SortPrimitive = string | number | null | undefined;

export interface DataColumn<T> {
  key: string;
  header: string;
  className?: string;
  sortValue?: (row: T) => SortPrimitive;
  render: (row: T) => ReactNode;
}

interface ResponsiveDataViewProps<T> {
  data: T[];
  columns: DataColumn<T>[];
  getRowKey: (row: T) => string | number;
  renderMobileCard: (row: T) => ReactNode;
  emptyState: ReactNode;
}

function compareSortValues(a: SortPrimitive, b: SortPrimitive): number {
  const aEmpty = a === null || a === undefined || a === '';
  const bEmpty = b === null || b === undefined || b === '';
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b), 'id-ID', {
    numeric: true,
    sensitivity: 'base',
  });
}

export function ResponsiveDataView<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  emptyState,
}: ResponsiveDataViewProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortableColumns = useMemo(
    () => columns.filter((c) => typeof c.sortValue === 'function'),
    [columns]
  );

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return data;
    const getVal = col.sortValue;
    const factor = sortDir === 'asc' ? 1 : -1;
    return [...data].sort((ra, rb) => compareSortValues(getVal(ra), getVal(rb)) * factor);
  }, [data, columns, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
      return;
    }
    if (sortDir === 'asc') {
      setSortDir('desc');
      return;
    }
    setSortKey(null);
  };

  if (data.length === 0) {
    return <>{emptyState}</>;
  }

  return (
    <>
      {/* Mobile Sort Bar + Compact Cards */}
      <div className="space-y-2.5 md:hidden">
        {sortableColumns.length > 0 && (
          <div className="flex items-center justify-between gap-2 px-1">
            <select
              aria-label="Urutkan kolom"
              value={sortKey ?? ''}
              onChange={(e) => {
                const next = e.target.value;
                setSortKey(next || null);
                setSortDir('asc');
              }}
              className="h-9 flex-1 px-3 text-xs font-medium text-ink bg-surface border border-hairline rounded-xl focus:outline-none"
            >
              <option value="">Urutan bawaan</option>
              {sortableColumns.map((col) => (
                <option key={col.key} value={col.key}>
                  Urut: {col.header}
                </option>
              ))}
            </select>
            {sortKey && (
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                className="whitespace-nowrap shrink-0 h-9 px-3 rounded-xl bg-surface border border-hairline text-xs font-semibold text-clinical inline-flex items-center gap-1 cursor-pointer"
              >
                {sortDir === 'asc' ? (
                  <>
                    <ArrowUp className="w-3.5 h-3.5" />
                    Asc
                  </>
                ) : (
                  <>
                    <ArrowDown className="w-3.5 h-3.5" />
                    Desc
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {sortedData.map((row) => (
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
                {columns.map((col) => {
                  const isSortable = typeof col.sortValue === 'function';
                  const isActive = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted ${col.className ?? ''}`}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          title={
                            isActive
                              ? sortDir === 'asc'
                                ? 'Ascending (klik untuk Descending)'
                                : 'Descending (klik untuk reset)'
                              : 'Urutkan Ascending / Descending'
                          }
                          className={`inline-flex items-center gap-1.5 uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                            isActive ? 'text-clinical font-bold' : 'hover:text-ink'
                          }`}
                        >
                          <span>{col.header}</span>
                          {isActive ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 shrink-0 opacity-60" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
              {sortedData.map((row) => (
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
