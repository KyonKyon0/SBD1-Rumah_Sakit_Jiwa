'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Eye, Users } from 'lucide-react';
import {
  createPasienAction,
  updatePasienAction,
  deletePasienAction,
} from '@/actions/pasien';
import {
  formatNoRM,
  formatTanggal,
  hitungUsia,
  toDateInputValue,
} from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchFilterBar } from '@/components/clinical/SearchFilterBar';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';
import type { Pasien } from '@/types/clinical';

export function PasienClient({
  patients,
  initialQuery,
  canEdit,
}: {
  patients: Pasien[];
  initialQuery: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [prevPatients, setPrevPatients] = useState<Pasien[]>(patients);
  const [rows, setRows] = useState<Pasien[]>(patients);
  const [isPending, startTransition] = useTransition();

  if (patients !== prevPatients) {
    setPrevPatients(patients);
    setRows(patients);
  }
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Pasien | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const [nma, setNma] = useState('');
  const [tglLhr, setTglLhr] = useState('');
  const [jnsKlmn, setJnsKlmn] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [almt, setAlmt] = useState('');
  const [ktkWli, setKtkWli] = useState('');
  const [tglMsk, setTglMsk] = useState(todayStr);

  const openCreate = () => {
    setEditing(null);
    setNma('');
    setTglLhr('');
    setJnsKlmn('Laki-laki');
    setAlmt('');
    setKtkWli('');
    setTglMsk(todayStr);
    setModalOpen(true);
  };

  const openEdit = (psn: Pasien) => {
    setEditing(psn);
    setNma(psn.nma);
    setTglLhr(toDateInputValue(psn.tgl_lhr));
    setJnsKlmn(psn.jns_klmn === 'Perempuan' ? 'Perempuan' : 'Laki-laki');
    setAlmt(psn.almt ?? '');
    setKtkWli(psn.ktk_wli ?? '');
    setTglMsk(toDateInputValue(psn.tgl_msk) || todayStr);
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const payload = {
        nma,
        tgl_lhr: tglLhr,
        jns_klmn: jnsKlmn,
        almt,
        ktk_wli: ktkWli,
        tgl_msk: tglMsk,
      };
      const res = editing
        ? await updatePasienAction(editing.id_psn, payload)
        : await createPasienAction(payload);

      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }

      if (editing) {
        setRows((prev) =>
          prev.map((p) => (p.id_psn === res.data.id_psn ? res.data : p))
        );
      } else {
        setRows((prev) => [res.data, ...prev]);
      }
      setModalOpen(false);
      setToast({
        type: 'success',
        text: editing
          ? 'Data pasien diperbarui.'
          : 'Pasien baru ditambahkan.',
      });
      router.refresh();
    });
  };

  const handleDelete = (psn: Pasien) => {
    if (!window.confirm(`Hapus data pasien "${psn.nma}"?`)) return;
    startTransition(async () => {
      const res = await deletePasienAction(psn.id_psn);
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setRows((prev) => prev.filter((p) => p.id_psn !== psn.id_psn));
      setToast({ type: 'success', text: `Pasien ${psn.nma} dihapus.` });
      router.refresh();
    });
  };

  const columns: DataColumn<Pasien>[] = [
    {
      key: 'id_psn',
      header: 'No. RM',
      sortValue: (row) => row.id_psn,
      render: (row) => (
        <span className="tabular-nums font-semibold text-clinical">
          {formatNoRM(row.id_psn)}
        </span>
      ),
    },
    {
      key: 'nma',
      header: 'Nama Pasien',
      sortValue: (row) => row.nma,
      render: (row) => (
        <div>
          <Link
            href={`/dashboard/pasien/${row.id_psn}`}
            className="font-semibold text-ink hover:text-clinical"
          >
            {row.nma}
          </Link>
          <p className="text-xs text-ink-muted">{row.almt ?? '-'}</p>
        </div>
      ),
    },
    {
      key: 'jns_klmn',
      header: 'Gender & Usia',
      sortValue: (row) => row.tgl_lhr ?? '',
      render: (row) => (
        <div className="space-y-1">
          <Badge tone={row.jns_klmn === 'Perempuan' ? 'info' : 'neutral'}>
            {row.jns_klmn ?? '-'}
          </Badge>
          <p className="text-xs text-ink-muted tabular-nums">
            {hitungUsia(row.tgl_lhr)}
          </p>
        </div>
      ),
    },
    {
      key: 'ktk_wli',
      header: 'Kontak Wali',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">{row.ktk_wli ?? '-'}</span>
      ),
    },
    {
      key: 'tgl_msk',
      header: 'Tgl. Masuk',
      sortValue: (row) => row.tgl_msk,
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">{formatTanggal(row.tgl_msk)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/dashboard/pasien/${row.id_psn}`}
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[34px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
          >
            <Eye className="w-3.5 h-3.5" />
            Detail
          </Link>
          {canEdit && (
            <>
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={() => openEdit(row)}
                disabled={isPending}
              >
                <Pencil className="w-3.5 h-3.5" />
                Ubah
              </GlassButton>
              <GlassButton
                variant="danger"
                size="sm"
                onClick={() => handleDelete(row)}
                disabled={isPending}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </GlassButton>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">Pasien</h1>

        {canEdit && (
          <GlassButton variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Pasien
          </GlassButton>
        )}
      </div>

      <SearchFilterBar
        placeholder="Cari nama pasien atau kontak..."
        initialQuery={initialQuery}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ResponsiveDataView
        data={rows}
        columns={columns}
        getRowKey={(row) => row.id_psn}
        emptyState={
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="Pasien tidak ditemukan"
            description={
              initialQuery
                ? `Tidak ada hasil untuk "${initialQuery}".`
                : 'Belum ada data pasien.'
            }
          />
        }
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/dashboard/pasien/${row.id_psn}`}
                className="text-sm font-semibold text-ink hover:text-clinical min-w-0 truncate"
              >
                {row.nma}
              </Link>
              <Badge tone="info" className="tabular-nums shrink-0">
                {formatNoRM(row.id_psn)}
              </Badge>
            </div>
            <p className="text-xs text-ink-muted truncate tabular-nums">
              {row.jns_klmn ?? '-'} • {hitungUsia(row.tgl_lhr)} • {row.ktk_wli ?? '-'}
            </p>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="text-[11px] text-ink-muted tabular-nums truncate">
                {formatTanggal(row.tgl_msk)}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={`/dashboard/pasien/${row.id_psn}`}
                  className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.98] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
                >
                  Detail
                </Link>
                {canEdit && (
                  <>
                    <GlassButton
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(row)}
                      disabled={isPending}
                      className="min-h-[32px] px-2.5"
                    >
                      Ubah
                    </GlassButton>
                    <GlassButton
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(row)}
                      disabled={isPending}
                      className="min-h-[32px] px-2.5"
                    >
                      Hapus
                    </GlassButton>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Pasien' : 'Pasien Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={nma}
              onChange={(e) => setNma(e.target.value)}
              placeholder="Contoh: Ahmad Fauzan"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Tanggal Lahir (Ulang Tahun)
                </label>
                {tglLhr && (
                  <span className="text-[11px] font-semibold text-clinical tabular-nums">
                    {hitungUsia(tglLhr)}
                  </span>
                )}
              </div>
              <input
                type="date"
                value={tglLhr}
                onChange={(e) => setTglLhr(e.target.value)}
                className="w-full h-11 px-3 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Jenis Kelamin *
              </label>
              <select
                value={jnsKlmn}
                onChange={(e) =>
                  setJnsKlmn(e.target.value as 'Laki-laki' | 'Perempuan')
                }
                className="w-full h-11 px-3 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Kontak Wali
              </label>
              <input
                type="text"
                maxLength={20}
                value={ktkWli}
                onChange={(e) => setKtkWli(e.target.value)}
                placeholder="0813..."
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tanggal Masuk Klinik *
              </label>
              <input
                type="date"
                required
                value={tglMsk}
                onChange={(e) => setTglMsk(e.target.value)}
                className="w-full h-11 px-3 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Alamat
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={almt}
              onChange={(e) => setAlmt(e.target.value)}
              placeholder="Alamat domisili..."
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
