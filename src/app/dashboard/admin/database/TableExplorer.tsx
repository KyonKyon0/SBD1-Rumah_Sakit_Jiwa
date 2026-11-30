'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { Plus, Search, X } from 'lucide-react';
import {
  deleteDatabaseRowAction,
  insertDatabaseRowAction,
  updateDatabaseRowAction,
} from '@/actions/database';
import { GlassButton } from '@/components/ui/GlassButton';
import type { ToastMessage } from '@/components/ui/Toast';
import { DB_TABLE_NAMES, type DbTableName } from '@/lib/validators/database';
import { RecordFormSheet } from './RecordFormSheet';
import { DatabaseTableView } from './TableDataViews';
import {
  createTableResolvers,
  getEditFormValues,
  getInitialFormValues,
  TABLE_LABELS,
  type DatabaseDataset,
  type FormValues,
} from './tableConfig';

export type { DatabaseDataset } from './tableConfig';

export function TableExplorer({
  currentUserId,
  activeTable,
  onSelectTable,
  dataset,
  onToast,
}: {
  currentUserId: string;
  activeTable: DbTableName;
  onSelectTable: (table: DbTableName) => void;
  dataset: DatabaseDataset;
  onToast: (toast: ToastMessage) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [formValues, setFormValues] = useState<FormValues>({});

  const resolvers = createTableResolvers(dataset);

  const counts: Record<DbTableName, number> = {
    psn: dataset.psn.length,
    dr: dataset.dr.length,
    pmrks: dataset.pmrks.length,
    s_trp: dataset.s_trp.length,
    rsp: dataset.rsp.length,
    profiles: dataset.profiles.length,
  };

  const openCreateModal = () => {
    const initial = getInitialFormValues(activeTable, dataset);
    if (!initial) return;
    setEditingId(null);
    setFormValues(initial);
    setModalOpen(true);
  };

  const openEditModal = (
    id: string | number,
    row: Parameters<typeof getEditFormValues>[1]
  ) => {
    setEditingId(id);
    setFormValues(getEditFormValues(activeTable, row));
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const payloadValues: Record<string, string | number | null> = {};
      for (const [k, v] of Object.entries(formValues)) {
        payloadValues[k] = (k === 'id_dr' || k === 'id_psn') && v === '' ? null : v;
      }
      const res =
        editingId !== null
          ? await updateDatabaseRowAction({
            table: activeTable,
            id: editingId,
            values: payloadValues,
          })
          : await insertDatabaseRowAction({
            table: activeTable,
            values: payloadValues,
          });

      if (!res.ok) {
        onToast({ type: 'error', text: res.error });
        return;
      }
      setModalOpen(false);
      onToast({
        type: 'success',
        text:
          editingId !== null
            ? `Baris pada tabel ${activeTable} diperbarui.`
            : `Baris baru ditambahkan ke ${activeTable}.`,
      });
    });
  };

  const handleDelete = (id: string | number, label: string) => {
    if (!window.confirm(`Hapus ${label} dari tabel ${activeTable}?`)) return;
    startTransition(async () => {
      const res = await deleteDatabaseRowAction(activeTable, id);
      if (!res.ok) {
        onToast({ type: 'error', text: res.error });
        return;
      }
      onToast({
        type: 'success',
        text: `Baris ${label} dihapus dari ${activeTable}.`,
      });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {DB_TABLE_NAMES.map((tbl) => {
          const active = tbl === activeTable;
          return (
            <button
              key={tbl}
              type="button"
              onClick={() => {
                onSelectTable(tbl);
                setSearch('');
              }}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer ${active
                ? 'bg-slate-900 dark:bg-[#0048AC] text-white shadow-sm'
                : 'bg-surface/90 hover:bg-surface text-ink-secondary border border-hairline'
                }`}
            >
              <span>{TABLE_LABELS[tbl]}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-recessed text-ink-muted'
                  }`}
              >
                {counts[tbl]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex-1 rounded-xl bg-surface border border-hairline flex items-center px-3 h-11 gap-2 shadow-[0_1px_4px_rgba(0,0,0,0.03)] focus-within:border-clinical/40 focus-within:ring-2 focus-within:ring-clinical/15">
          <Search className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Filter baris ${activeTable}...`}
            className="flex-1 min-w-0 bg-transparent text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus filter"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-recessed text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activeTable === 'profiles' ? (
          <Link
            href="/dashboard/admin"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold bg-glass hover:bg-surface text-ink backdrop-blur-xl border border-hairline shadow-xs transition-all duration-150"
          >
            Kelola Auth
          </Link>
        ) : (
          <GlassButton variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            Baris
          </GlassButton>
        )}
      </div>

      <DatabaseTableView
        activeTable={activeTable}
        dataset={dataset}
        resolvers={resolvers}
        searchQuery={search}
        isPending={isPending}
        onEdit={openEditModal}
        onDelete={handleDelete}
      />

      <RecordFormSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        activeTable={activeTable}
        editingId={editingId}
        currentUserId={currentUserId}
        formValues={formValues}
        onUpdateField={(key, val) =>
          setFormValues((prev) => ({ ...prev, [key]: val }))
        }
        onSubmit={handleSubmit}
        isPending={isPending}
        dataset={dataset}
        resolveExamLabel={resolvers.examLabel}
      />
    </div>
  );
}
