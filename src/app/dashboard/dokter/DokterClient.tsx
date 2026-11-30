'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Stethoscope } from 'lucide-react';
import {
  createDokterAction,
  updateDokterAction,
  deleteDokterAction,
} from '@/actions/dokter';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchFilterBar } from '@/components/clinical/SearchFilterBar';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';
import type { Dokter } from '@/types/clinical';

export function DokterClient({
  doctors,
  initialQuery,
  canEdit,
}: {
  doctors: Dokter[];
  initialQuery: string;
  canEdit: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Dokter | null>(null);

  const [nama, setNama] = useState('');
  const [sps, setSps] = useState('');
  const [noStr, setNoStr] = useState('');
  const [noTelp, setNoTelp] = useState('');

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setSps('');
    setNoStr('');
    setNoTelp('');
    setModalOpen(true);
  };

  const openEdit = (doc: Dokter) => {
    setEditing(doc);
    setNama(doc.nama);
    setSps(doc.sps ?? '');
    setNoStr(doc.no_str);
    setNoTelp(doc.no_telp ?? '');
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const payload = {
        nama,
        sps,
        no_str: noStr,
        no_telp: noTelp,
      };
      const res = editing
        ? await updateDokterAction(editing.id_dr, payload)
        : await createDokterAction(payload);

      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }

      setModalOpen(false);
      setToast({
        type: 'success',
        text: editing ? 'Data dokter diperbarui.' : 'Dokter baru ditambahkan.',
      });
    });
  };

  const handleDelete = (doc: Dokter) => {
    if (!window.confirm(`Hapus data dokter "${doc.nama}"?`)) return;
    startTransition(async () => {
      const res = await deleteDokterAction(doc.id_dr);
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setToast({ type: 'success', text: `Dokter ${doc.nama} dihapus.` });
    });
  };

  const columns: DataColumn<Dokter>[] = [
    {
      key: 'id_dr',
      header: 'ID',
      sortValue: (row) => row.id_dr,
      render: (row) => (
        <span className="tabular-nums font-semibold text-ink-secondary">
          DR-{String(row.id_dr).padStart(3, '0')}
        </span>
      ),
    },
    {
      key: 'nama',
      header: 'Nama Dokter',
      sortValue: (row) => row.nama,
      render: (row) => <span className="font-semibold text-ink">{row.nama}</span>,
    },
    {
      key: 'sps',
      header: 'Spesialisasi',
      sortValue: (row) => row.sps ?? '',
      render: (row) =>
        row.sps ? (
          <Badge tone="info">{row.sps}</Badge>
        ) : (
          <span className="text-ink-muted">-</span>
        ),
    },
    {
      key: 'no_str',
      header: 'No. STR',
      render: (row) => (
        <span className="tabular-nums font-medium text-ink-secondary">{row.no_str}</span>
      ),
    },
    {
      key: 'no_telp',
      header: 'Telepon',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">{row.no_telp ?? '-'}</span>
      ),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Aksi',
            className: 'text-right',
            render: (row: Dokter) => (
              <div className="inline-flex items-center justify-end gap-1.5">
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
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">Dokter</h1>

        {canEdit && (
          <GlassButton variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Dokter
          </GlassButton>
        )}
      </div>

      <SearchFilterBar
        placeholder="Cari nama dokter atau No. STR..."
        initialQuery={initialQuery}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ResponsiveDataView
        data={doctors}
        columns={columns}
        getRowKey={(row) => row.id_dr}
        emptyState={
          <EmptyState
            icon={<Stethoscope className="w-5 h-5" />}
            title="Dokter tidak ditemukan"
            description={
              initialQuery
                ? `Tidak ada hasil untuk "${initialQuery}".`
                : 'Belum ada data dokter.'
            }
          />
        }
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink min-w-0 truncate">
                {row.nama}
              </p>
              <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                DR-{String(row.id_dr).padStart(3, '0')}
              </span>
            </div>
            {row.sps && (
              <div>
                <Badge tone="info" className="max-w-full truncate">
                  {row.sps}
                </Badge>
              </div>
            )}
            <p className="text-xs text-ink-muted tabular-nums truncate">
              {row.no_str} • {row.no_telp ?? '-'}
            </p>
            {canEdit && (
              <div className="flex justify-end gap-1.5 pt-2 border-t border-hairline">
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
              </div>
            )}
          </div>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Dokter' : 'Dokter Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nama &amp; Gelar *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="dr. Hendra Wijaya, Sp.KJ"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Spesialisasi
            </label>
            <input
              type="text"
              maxLength={50}
              value={sps}
              onChange={(e) => setSps(e.target.value)}
              placeholder="Psikiatri Dewasa"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Nomor STR *
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={noStr}
                onChange={(e) => setNoStr(e.target.value)}
                placeholder="STR-..."
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                No. Telepon
              </label>
              <input
                type="text"
                maxLength={20}
                value={noTelp}
                onChange={(e) => setNoTelp(e.target.value)}
                placeholder="0812..."
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>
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
