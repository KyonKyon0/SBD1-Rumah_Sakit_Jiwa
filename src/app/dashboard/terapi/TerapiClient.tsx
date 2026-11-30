'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Trash2, Printer, Activity } from 'lucide-react';
import {
  createTerapiAction,
  updateTerapiAction,
  deleteTerapiAction,
} from '@/actions/terapi';
import {
  formatNoRM,
  formatTanggalWaktu,
  toDateTimeLocalInput,
} from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchFilterBar } from '@/components/clinical/SearchFilterBar';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';
import type { Pasien, UserRole } from '@/types/clinical';

export interface LatestDiagnosisInfo {
  tgl: string;
  dgns: string;
  cttn: string | null;
}

export interface TerapiRow {
  id_trp: number;
  id_psn: number;
  tgl: string;
  jns_trp: string | null;
  nm_trps: string | null;
  cat_prog: string | null;
  psn?: { nma: string } | null;
}

export function TerapiClient({
  therapies,
  patients,
  latestDiagnoses,
  initialQuery,
  role,
  readOnly = false,
  defaultTherapistName,
}: {
  therapies: TerapiRow[];
  patients: Pasien[];
  latestDiagnoses: Record<number, LatestDiagnosisInfo>;
  initialQuery: string;
  role: UserRole;
  readOnly?: boolean;
  defaultTherapistName: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TerapiRow | null>(null);

  const [idPsn, setIdPsn] = useState<string>(
    patients[0] ? String(patients[0].id_psn) : ''
  );
  const [tgl, setTgl] = useState<string>(toDateTimeLocalInput());
  const [jnsTrp, setJnsTrp] = useState('');
  const [nmTrps, setNmTrps] = useState(defaultTherapistName);
  const [catProg, setCatProg] = useState('');

  const canCreateOrEdit = (role === 'admin' || role === 'terapis') && !readOnly;
  const canDelete = (role === 'admin' || role === 'terapis') && !readOnly;
  const selectedDiagnosis = idPsn ? latestDiagnoses[Number(idPsn)] ?? null : null;

  const openCreate = () => {
    setEditing(null);
    setIdPsn(patients[0] ? String(patients[0].id_psn) : '');
    setTgl(toDateTimeLocalInput());
    setJnsTrp('');
    setNmTrps(defaultTherapistName);
    setCatProg('');
    setModalOpen(true);
  };

  const openEdit = (row: TerapiRow) => {
    setEditing(row);
    setIdPsn(String(row.id_psn));
    setTgl(toDateTimeLocalInput(row.tgl));
    setJnsTrp(row.jns_trp ?? '');
    setNmTrps(row.nm_trps ?? '');
    setCatProg(row.cat_prog ?? '');
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const payload = {
        id_psn: Number(idPsn),
        tgl,
        jns_trp: jnsTrp,
        nm_trps: nmTrps,
        cat_prog: catProg,
      };
      const res = editing
        ? await updateTerapiAction(editing.id_trp, payload)
        : await createTerapiAction(payload);

      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }

      setModalOpen(false);
      setToast({
        type: 'success',
        text: editing ? 'Sesi terapi diperbarui.' : 'Sesi terapi dicatat.',
      });
    });
  };

  const handleDelete = (row: TerapiRow) => {
    if (!window.confirm(`Hapus sesi terapi #${row.id_trp}?`)) return;
    startTransition(async () => {
      const res = await deleteTerapiAction(row.id_trp);
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setToast({ type: 'success', text: `Sesi terapi #${row.id_trp} dihapus.` });
    });
  };

  const columns: DataColumn<TerapiRow>[] = [
    {
      key: 'tgl',
      header: 'Waktu',
      sortValue: (row) => new Date(row.tgl).getTime(),
      render: (row) => (
        <div>
          <span className="font-semibold text-ink tabular-nums">
            #{row.id_trp}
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
            href={`/dashboard/pasien/${row.id_psn}?tab=terapi`}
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
      key: 'jns_trp',
      header: 'Jenis & Terapis',
      sortValue: (row) => row.jns_trp ?? '',
      render: (row) => (
        <div className="space-y-1">
          <Badge tone="warning" className="max-w-[220px] truncate">
            {row.jns_trp ?? 'Terapi'}
          </Badge>
          <p className="text-xs text-ink-secondary">{row.nm_trps ?? '-'}</p>
        </div>
      ),
    },
    {
      key: 'cat_prog',
      header: 'Progress Note',
      render: (row) => (
        <p className="max-w-md text-sm text-ink-secondary leading-relaxed">
          {row.cat_prog ?? '-'}
        </p>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/print/terapi/${row.id_psn}`}
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[34px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
          >
            <Printer className="w-3.5 h-3.5 text-ink-muted" />
            Kartu
          </Link>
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
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">Terapi</h1>

        {canCreateOrEdit && (
          <GlassButton variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Catat
          </GlassButton>
        )}
      </div>

      <SearchFilterBar
        placeholder="Cari pasien, jenis terapi, atau terapis..."
        initialQuery={initialQuery}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ResponsiveDataView
        data={therapies}
        columns={columns}
        getRowKey={(row) => row.id_trp}
        emptyState={
          <EmptyState
            icon={<Activity className="w-5 h-5" />}
            title="Belum ada sesi terapi"
            description="Tidak ditemukan catatan terapi yang sesuai."
          />
        }
        renderMobileCard={(row) => (
          <div className="space-y-2">
            {/* Row 1: Patient Name + Compact Date */}
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/dashboard/pasien/${row.id_psn}?tab=terapi`}
                className="text-sm font-semibold text-ink hover:text-clinical min-w-0 truncate"
              >
                {row.psn?.nma ?? `Pasien #${row.id_psn}`}
              </Link>
              <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                {formatTanggalWaktu(row.tgl)}
              </span>
            </div>

            {/* Row 2: Clean Therapy Type Tag on its own row */}
            <div>
              <Badge tone="warning" className="max-w-full truncate">
                {row.jns_trp ?? 'Terapi'}
              </Badge>
            </div>

            {/* Progress Note */}
            <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
              {row.cat_prog ?? '-'}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="text-[11px] text-ink-muted truncate">
                {row.nm_trps ?? '-'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={`/print/terapi/${row.id_psn}`}
                  className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-full text-xs font-semibold bg-glass hover:bg-surface text-ink backdrop-blur-xl border border-hairline shadow-xs"
                >
                  Kartu
                </Link>
                {canCreateOrEdit && (
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(row)}
                    className="min-h-[32px] px-2.5"
                  >
                    Ubah
                  </GlassButton>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Sesi Terapi' : 'Catat Terapi'}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Pasien *
            </label>
            <select
              required
              value={idPsn}
              onChange={(e) => setIdPsn(e.target.value)}
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            >
              <option value="">-- Pilih Pasien --</option>
              {patients.map((p) => (
                <option key={p.id_psn} value={p.id_psn}>
                  {formatNoRM(p.id_psn)} — {p.nma}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-recessed border border-hairline p-3 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-clinical">
              Rujukan Diagnosa Dokter (Read-Only)
            </p>
            {selectedDiagnosis ? (
              <>
                <p className="text-xs font-semibold text-ink">
                  {selectedDiagnosis.dgns}
                </p>
                {selectedDiagnosis.cttn && (
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {selectedDiagnosis.cttn}
                  </p>
                )}
                <p className="text-[11px] text-ink-muted tabular-nums">
                  {formatTanggalWaktu(selectedDiagnosis.tgl)}
                </p>
              </>
            ) : (
              <p className="text-xs text-ink-muted">
                Belum ada catatan pemeriksaan dokter untuk pasien ini.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Waktu Sesi *
              </label>
              <input
                type="datetime-local"
                required
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                className="w-full h-11 px-3 text-[14px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Jenis Terapi *
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={jnsTrp}
                onChange={(e) => setJnsTrp(e.target.value)}
                placeholder="CBT / Konseling"
                className="w-full h-11 px-3 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nama Terapis *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={nmTrps}
              onChange={(e) => setNmTrps(e.target.value)}
              placeholder="Ns. Maya Putri, S.Kep"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Progress Note *
            </label>
            <textarea
              rows={3}
              required
              value={catProg}
              onChange={(e) => setCatProg(e.target.value)}
              placeholder="Catatan perkembangan pasien..."
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              onClick={() => setModalOpen(false)}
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
