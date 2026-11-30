'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Plus,
  Printer,
  Pencil,
  Trash2,
  Stethoscope,
  Search,
  X,
  ArrowRight,
} from 'lucide-react';
import {
  updatePemeriksaanAction,
  deletePemeriksaanAction,
} from '@/actions/pemeriksaan';
import { formatNoRM, formatTanggalWaktu } from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';
import type { UserRole } from '@/types/clinical';

export interface PemeriksaanRow {
  id_pmrks: number;
  id_psn: number;
  id_dr: number;
  tgl: string;
  dgns: string;
  cttn: string | null;
  psn?: { nma: string } | null;
  dr?: { nama: string } | null;
  rsp?: Array<{ id_rsp: number; nm_obt: string }>;
}

export function PemeriksaanListClient({
  rows,
  initialQuery,
  initialFrom,
  initialTo,
  role,
  readOnly = false,
}: {
  rows: PemeriksaanRow[];
  initialQuery: string;
  initialFrom: string;
  initialTo: string;
  role: UserRole;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [q, setQ] = useState(initialQuery);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const [editing, setEditing] = useState<PemeriksaanRow | null>(null);
  const [dgns, setDgns] = useState('');
  const [cttn, setCttn] = useState('');

  const canReadResep = role === 'admin' || role === 'dokter';
  const canCreateOrEdit = canReadResep && !readOnly;
  const canDelete = role === 'admin' && !readOnly;

  const applyFilter = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (q.trim()) params.set('q', q.trim());
    else params.delete('q');
    if (from) params.set('from', from);
    else params.delete('from');
    if (to) params.set('to', to);
    else params.delete('to');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const resetFilter = () => {
    setQ('');
    setFrom('');
    setTo('');
    router.push(pathname);
  };

  const openEdit = (row: PemeriksaanRow) => {
    setEditing(row);
    setDgns(row.dgns);
    setCttn(row.cttn ?? '');
  };

  const handleUpdate = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await updatePemeriksaanAction({
        id_pmrks: editing.id_pmrks,
        dgns,
        cttn,
      });
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setEditing(null);
      setToast({ type: 'success', text: 'Pemeriksaan diperbarui.' });
    });
  };

  const handleDelete = (row: PemeriksaanRow) => {
    if (!window.confirm(`Hapus rekam pemeriksaan #${row.id_pmrks}?`)) return;
    startTransition(async () => {
      const res = await deletePemeriksaanAction(row.id_pmrks);
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setToast({ type: 'success', text: `Pemeriksaan #${row.id_pmrks} dihapus.` });
    });
  };

  const columns: DataColumn<PemeriksaanRow>[] = [
    {
      key: 'tgl',
      header: 'Waktu',
      sortValue: (row) => new Date(row.tgl).getTime(),
      render: (row) => (
        <div>
          <span className="font-semibold text-ink tabular-nums">
            #{row.id_pmrks}
          </span>
          <p className="text-xs text-ink-muted tabular-nums">
            {formatTanggalWaktu(row.tgl)}
          </p>
        </div>
      ),
    },
    {
      key: 'psn',
      header: 'Pasien',
      sortValue: (row) => row.psn?.nma ?? `Pasien #${row.id_psn}`,
      render: (row) => (
        <div>
          <Link
            href={`/dashboard/pasien/${row.id_psn}`}
            className="font-semibold text-ink hover:text-clinical"
          >
            {row.psn?.nma ?? `Pasien #${row.id_psn}`}
          </Link>
          <p className="text-xs text-ink-muted tabular-nums">
            {formatNoRM(row.id_psn)}
          </p>
        </div>
      ),
    },
    {
      key: 'dgns',
      header: 'Diagnosis',
      sortValue: (row) => row.dgns,
      render: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="font-semibold text-ink">{row.dgns}</p>
          {row.cttn && <p className="text-xs text-ink-muted line-clamp-2">{row.cttn}</p>}
        </div>
      ),
    },
    ...(canReadResep
      ? [
          {
            key: 'dokter_resep',
            header: 'Dokter & Resep',
            sortValue: (row: PemeriksaanRow) => row.dr?.nama ?? '',
            render: (row: PemeriksaanRow) => (
              <div className="space-y-1">
                <p className="text-xs font-medium text-ink-secondary">
                  {row.dr?.nama ?? '-'}
                </p>
                <Badge tone={(row.rsp?.length ?? 0) > 0 ? 'success' : 'neutral'}>
                  <span className="tabular-nums">{row.rsp?.length ?? 0}</span> obat
                </Badge>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'actions',
      header: 'Aksi',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {canReadResep && (
            <Link
              href={`/print/resep/${row.id_pmrks}`}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[34px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
            >
              <Printer className="w-3.5 h-3.5 text-ink-muted" />
              Resep
            </Link>
          )}
          {canCreateOrEdit && (
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => openEdit(row)}
              disabled={isPending}
            >
              <Pencil className="w-3.5 h-3.5" />
              Ubah
            </GlassButton>
          )}
          {canDelete && (
            <GlassButton
              variant="danger"
              size="sm"
              onClick={() => handleDelete(row)}
              disabled={isPending}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus
            </GlassButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">
          Pemeriksaan
        </h1>

        {canCreateOrEdit && (
          <Link
            href="/dashboard/pemeriksaan/baru"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.98] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            Periksa
          </Link>
        )}
      </div>

      {/* Sleek Search + Side-by-Side Dates */}
      <form onSubmit={applyFilter} className="space-y-2.5">
        <div className="rounded-xl bg-surface border border-hairline flex items-center px-3 h-11 gap-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus-within:border-clinical/40 focus-within:ring-2 focus-within:ring-clinical/15">
          <Search className="w-4 h-4 text-ink-muted shrink-0 pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari dokter atau diagnosis..."
            aria-label="Cari dokter atau diagnosis"
            className="flex-1 min-w-0 bg-transparent text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {(q || from || to) && (
            <button
              type="button"
              onClick={resetFilter}
              aria-label="Reset filter"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-recessed text-ink-muted hover:text-ink hover:bg-[#E5E5EA] transition-colors duration-150 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Terapkan filter"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.96] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input
            id="exam-from"
            type="date"
            aria-label="Dari tanggal"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full h-10 px-3 text-xs sm:text-sm bg-surface border border-hairline rounded-xl text-ink-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <input
            id="exam-to"
            type="date"
            aria-label="Sampai tanggal"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full h-10 px-3 text-xs sm:text-sm bg-surface border border-hairline rounded-xl text-ink-secondary focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>
      </form>

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ResponsiveDataView
        data={rows}
        columns={columns}
        getRowKey={(row) => row.id_pmrks}
        emptyState={
          <EmptyState
            icon={<Stethoscope className="w-5 h-5" />}
            title="Belum ada pemeriksaan"
            description="Tidak ditemukan data pemeriksaan sesuai filter."
          />
        }
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/dashboard/pasien/${row.id_psn}`}
                className="text-sm font-semibold text-ink hover:text-clinical min-w-0 truncate"
              >
                {row.psn?.nma ?? `Pasien #${row.id_psn}`}
              </Link>
              <Badge tone="info" className="tabular-nums shrink-0">
                #{row.id_pmrks}
              </Badge>
            </div>
            <p className="text-xs font-medium text-ink-secondary line-clamp-2">
              {row.dgns}
            </p>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="text-[11px] text-ink-muted truncate tabular-nums">
                {formatTanggalWaktu(row.tgl)}
                {canCreateOrEdit ? ` • ${row.rsp?.length ?? 0} obat` : ''}
              </span>
              {canCreateOrEdit && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/print/resep/${row.id_pmrks}`}
                    className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-full text-xs font-semibold bg-glass hover:bg-surface text-ink backdrop-blur-xl border border-hairline shadow-xs"
                  >
                    <Printer className="w-3 h-3 text-ink-muted" />
                    Resep
                  </Link>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(row)}
                    className="min-h-[32px] px-2.5"
                  >
                    Ubah
                  </GlassButton>
                </div>
              )}
            </div>
          </div>
        )}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Ubah Pemeriksaan #${editing?.id_pmrks ?? ''}`}
      >
        <form onSubmit={handleUpdate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Diagnosis *
            </label>
            <textarea
              rows={3}
              required
              value={dgns}
              onChange={(e) => setDgns(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Catatan Klinis
            </label>
            <textarea
              rows={3}
              value={cttn}
              onChange={(e) => setCttn(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              onClick={() => setEditing(null)}
              disabled={isPending}
            >
              Batal
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={isPending}>
              {isPending ? 'Menyimpan...' : 'Simpan'}
            </GlassButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
