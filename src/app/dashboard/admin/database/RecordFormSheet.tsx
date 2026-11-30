'use client';

import type { FormEvent } from 'react';
import { GlassButton } from '@/components/ui/GlassButton';
import { Modal } from '@/components/ui/Modal';
import { formatNoRM } from '@/lib/format';
import type { DbTableName } from '@/lib/validators/database';
import type { DatabaseDataset, FormValues } from './tableConfig';

const INPUT_CLASS =
  'w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150';

const LABEL_CLASS =
  'block text-[11px] font-semibold uppercase tracking-wider text-ink-muted';

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <div className="space-y-1">
      <label className={LABEL_CLASS}>{label}</label>
      <input
        type={type}
        required={required}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className={LABEL_CLASS}>{label}</label>
      <textarea
        rows={2}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
      />
    </div>
  );
}

export function RecordFormSheet({
  open,
  onClose,
  activeTable,
  editingId,
  currentUserId,
  formValues,
  onUpdateField,
  onSubmit,
  isPending,
  dataset,
  resolveExamLabel,
}: {
  open: boolean;
  onClose: () => void;
  activeTable: DbTableName;
  editingId: string | number | null;
  currentUserId: string;
  formValues: FormValues;
  onUpdateField: (key: string, val: string) => void;
  onSubmit: (event: FormEvent) => void;
  isPending: boolean;
  dataset: DatabaseDataset;
  resolveExamLabel: (idPmrks: number) => string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingId !== null
          ? `Ubah ${activeTable} (${String(editingId).slice(0, 12)})`
          : `Tambah Baris · ${activeTable}`
      }
    >
      <form onSubmit={onSubmit} className="space-y-3.5">
        {activeTable === 'dr' && (
          <>
            <FieldInput
              label="Nama Dokter *"
              required
              maxLength={100}
              value={formValues.nama ?? ''}
              onChange={(v) => onUpdateField('nama', v)}
            />
            <FieldInput
              label="Spesialisasi"
              maxLength={50}
              value={formValues.sps ?? ''}
              onChange={(v) => onUpdateField('sps', v)}
            />
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label="Nomor STR *"
                required
                maxLength={50}
                value={formValues.no_str ?? ''}
                onChange={(v) => onUpdateField('no_str', v)}
              />
              <FieldInput
                label="No. Telepon"
                maxLength={20}
                value={formValues.no_telp ?? ''}
                onChange={(v) => onUpdateField('no_telp', v)}
              />
            </div>
          </>
        )}

        {activeTable === 'psn' && (
          <>
            <FieldInput
              label="Nama Pasien *"
              required
              maxLength={100}
              value={formValues.nma ?? ''}
              onChange={(v) => onUpdateField('nma', v)}
            />
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label="Tanggal Lahir"
                type="date"
                value={formValues.tgl_lhr ?? ''}
                onChange={(v) => onUpdateField('tgl_lhr', v)}
              />
              <div className="space-y-1">
                <label className={LABEL_CLASS}>Jenis Kelamin *</label>
                <select
                  value={formValues.jns_klmn ?? 'Laki-laki'}
                  onChange={(e) => onUpdateField('jns_klmn', e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label="Kontak Wali"
                maxLength={20}
                value={formValues.ktk_wli ?? ''}
                onChange={(v) => onUpdateField('ktk_wli', v)}
              />
              <FieldInput
                label="Tanggal Masuk *"
                type="date"
                required
                value={formValues.tgl_msk ?? ''}
                onChange={(v) => onUpdateField('tgl_msk', v)}
              />
            </div>
            <FieldTextarea
              label="Alamat"
              value={formValues.almt ?? ''}
              onChange={(v) => onUpdateField('almt', v)}
            />
          </>
        )}

        {activeTable === 'pmrks' && (
          <>
            <div className="space-y-1">
              <label className={LABEL_CLASS}>Pasien (id_psn) *</label>
              <select
                required
                value={formValues.id_psn ?? ''}
                onChange={(e) => onUpdateField('id_psn', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">-- Pilih Pasien --</option>
                {dataset.psn.map((p) => (
                  <option key={p.id_psn} value={p.id_psn}>
                    {formatNoRM(p.id_psn)} · {p.nma}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLASS}>Dokter (id_dr) *</label>
              <select
                required
                value={formValues.id_dr ?? ''}
                onChange={(e) => onUpdateField('id_dr', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">-- Pilih Dokter --</option>
                {dataset.dr.map((d) => (
                  <option key={d.id_dr} value={d.id_dr}>
                    #{d.id_dr} · {d.nama}
                  </option>
                ))}
              </select>
            </div>
            <FieldInput
              label="Waktu (tgl) *"
              type="datetime-local"
              required
              value={formValues.tgl ?? ''}
              onChange={(v) => onUpdateField('tgl', v)}
            />
            <FieldTextarea
              label="Diagnosis (dgns) *"
              required
              value={formValues.dgns ?? ''}
              onChange={(v) => onUpdateField('dgns', v)}
            />
            <FieldTextarea
              label="Catatan (cttn)"
              value={formValues.cttn ?? ''}
              onChange={(v) => onUpdateField('cttn', v)}
            />
          </>
        )}

        {activeTable === 's_trp' && (
          <>
            <div className="space-y-1">
              <label className={LABEL_CLASS}>Pasien (id_psn) *</label>
              <select
                required
                value={formValues.id_psn ?? ''}
                onChange={(e) => onUpdateField('id_psn', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">-- Pilih Pasien --</option>
                {dataset.psn.map((p) => (
                  <option key={p.id_psn} value={p.id_psn}>
                    {formatNoRM(p.id_psn)} · {p.nma}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label="Waktu (tgl) *"
                type="datetime-local"
                required
                value={formValues.tgl ?? ''}
                onChange={(v) => onUpdateField('tgl', v)}
              />
              <FieldInput
                label="Jenis Terapi *"
                required
                maxLength={50}
                value={formValues.jns_trp ?? ''}
                onChange={(v) => onUpdateField('jns_trp', v)}
              />
            </div>
            <FieldInput
              label="Nama Terapis *"
              required
              maxLength={100}
              value={formValues.nm_trps ?? ''}
              onChange={(v) => onUpdateField('nm_trps', v)}
            />
            <FieldTextarea
              label="Progress Note *"
              required
              value={formValues.cat_prog ?? ''}
              onChange={(v) => onUpdateField('cat_prog', v)}
            />
          </>
        )}

        {activeTable === 'rsp' && (
          <>
            <div className="space-y-1">
              <label className={LABEL_CLASS}>Pemeriksaan (id_pmrks) *</label>
              <select
                required
                value={formValues.id_pmrks ?? ''}
                onChange={(e) => onUpdateField('id_pmrks', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">-- Pilih Pemeriksaan --</option>
                {dataset.pmrks.map((m) => (
                  <option key={m.id_pmrks} value={m.id_pmrks}>
                    {resolveExamLabel(m.id_pmrks)}
                  </option>
                ))}
              </select>
            </div>
            <FieldInput
              label="Nama Obat (nm_obt) *"
              required
              maxLength={100}
              value={formValues.nm_obt ?? ''}
              onChange={(v) => onUpdateField('nm_obt', v)}
            />
            <div className="grid grid-cols-2 gap-3">
              <FieldInput
                label="Dosis (dss)"
                maxLength={50}
                value={formValues.dss ?? ''}
                onChange={(v) => onUpdateField('dss', v)}
              />
              <FieldInput
                label="Keterangan (ket)"
                maxLength={100}
                value={formValues.ket ?? ''}
                onChange={(v) => onUpdateField('ket', v)}
              />
            </div>
          </>
        )}

        {activeTable === 'profiles' && (
          <>
            <FieldInput
              label="Nama Lengkap *"
              required
              maxLength={100}
              value={formValues.full_name ?? ''}
              onChange={(v) => onUpdateField('full_name', v)}
            />
            <div className="space-y-1">
              <label className={LABEL_CLASS}>Peran *</label>
              <select
                value={formValues.role ?? 'terapis'}
                disabled={editingId === currentUserId}
                onChange={(e) => onUpdateField('role', e.target.value)}
                className={`${INPUT_CLASS} disabled:opacity-60`}
              >
                <option value="admin">admin</option>
                <option value="dokter">dokter</option>
                <option value="terapis">terapis</option>
              </select>
            </div>
            {formValues.role === 'dokter' && (
              <div className="space-y-1">
                <label className={LABEL_CLASS}>Tautan Dokter (id_dr)</label>
                <select
                  value={formValues.id_dr ?? ''}
                  onChange={(e) => onUpdateField('id_dr', e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">-- Tidak Ditautkan --</option>
                  {dataset.dr.map((d) => (
                    <option key={d.id_dr} value={d.id_dr}>
                      #{d.id_dr} · {d.nama}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <GlassButton
            variant="secondary"
            onClick={onClose}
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
  );
}
