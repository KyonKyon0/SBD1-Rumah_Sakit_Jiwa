'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Printer, Save } from 'lucide-react';
import { createPemeriksaanWithResepAction } from '@/actions/pemeriksaan';
import { formatNoRM, toDateTimeLocalInput } from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { ResepBuilder } from '@/components/clinical/ResepBuilder';
import type { ResepItemInput } from '@/lib/validators/pemeriksaan';
import type { Dokter, Pasien } from '@/types/clinical';

export function PemeriksaanBaruForm({
  patients,
  doctors,
  lockedDoctorId,
  initialPasienId,
}: {
  patients: Pasien[];
  doctors: Dokter[];
  lockedDoctorId: number | null;
  initialPasienId?: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [createdIdPmrks, setCreatedIdPmrks] = useState<number | null>(null);

  const [idPsn, setIdPsn] = useState<string>(
    initialPasienId ? String(initialPasienId) : patients[0] ? String(patients[0].id_psn) : ''
  );
  const [idDr, setIdDr] = useState<string>(
    lockedDoctorId
      ? String(lockedDoctorId)
      : doctors[0]
      ? String(doctors[0].id_dr)
      : ''
  );
  const [tgl, setTgl] = useState<string>(toDateTimeLocalInput());
  const [dgns, setDgns] = useState('');
  const [cttn, setCttn] = useState('');
  const [resep, setResep] = useState<ResepItemInput[]>([
    { nm_obt: '', dss: '', ket: '' },
  ]);

  const isDoctorLocked = lockedDoctorId !== null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setToast(null);

    const activeResep = resep.filter(
      (item) =>
        item.nm_obt.trim() !== '' ||
        (item.dss ?? '').trim() !== '' ||
        (item.ket ?? '').trim() !== ''
    );

    startTransition(async () => {
      const res = await createPemeriksaanWithResepAction({
        id_psn: Number(idPsn),
        id_dr: Number(idDr),
        tgl,
        dgns,
        cttn,
        resep: activeResep,
      });

      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }

      setCreatedIdPmrks(res.data.id_pmrks);
      setToast({
        type: 'success',
        text: `Pemeriksaan #${res.data.id_pmrks} dan resep berhasil disimpan.`,
      });
    });
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold tracking-tight text-ink">
        Pemeriksaan Baru
      </h1>

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {createdIdPmrks !== null ? (
        <section className="bg-surface border border-hairline rounded-[20px] p-5 sm:p-6 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#15803D] dark:text-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-ink">
                Pemeriksaan Tersimpan
              </h2>
              <p className="mt-0.5 text-sm text-ink-secondary tabular-nums">
                Rekam medis #{createdIdPmrks}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              href={`/print/resep/${createdIdPmrks}`}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.98] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Resep
            </Link>
            <Link
              href="/dashboard/pemeriksaan"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
            >
              Lihat Daftar
            </Link>
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setCreatedIdPmrks(null);
                setDgns('');
                setCttn('');
                setResep([{ nm_obt: '', dss: '', ket: '' }]);
                setToast(null);
              }}
              className="min-h-[40px] px-4"
            >
              Input Baru
            </GlassButton>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-surface border border-hairline rounded-[20px] p-4 sm:p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label
                htmlFor="pasien"
                className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Pasien *
              </label>
              <select
                id="pasien"
                required
                disabled={isPending}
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

            <div className="space-y-1">
              <label
                htmlFor="dokter"
                className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Dokter * {isDoctorLocked ? '(Terkunci)' : ''}
              </label>
              <select
                id="dokter"
                required
                disabled={isPending || isDoctorLocked}
                value={idDr}
                onChange={(e) => setIdDr(e.target.value)}
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 disabled:opacity-60 focus:outline-none transition-colors duration-150"
              >
                <option value="">-- Pilih Dokter --</option>
                {doctors.map((d) => (
                  <option key={d.id_dr} value={d.id_dr}>
                    {d.nama} ({d.no_str})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label
                htmlFor="tgl"
                className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                Waktu Pemeriksaan *
              </label>
              <input
                id="tgl"
                type="datetime-local"
                required
                disabled={isPending}
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="dgns"
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Diagnosis *
            </label>
            <textarea
              id="dgns"
              rows={2}
              required
              disabled={isPending}
              value={dgns}
              onChange={(e) => setDgns(e.target.value)}
              placeholder="Contoh: Gangguan Kecemasan Menyeluruh (F41.1)"
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 placeholder:text-ink-muted focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="cttn"
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Catatan Klinis
            </label>
            <textarea
              id="cttn"
              rows={2}
              disabled={isPending}
              value={cttn}
              onChange={(e) => setCttn(e.target.value)}
              placeholder="Anamnesis dan tindak lanjut..."
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 placeholder:text-ink-muted focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="pt-2 border-t border-hairline">
            <ResepBuilder items={resep} onChange={setResep} disabled={isPending} />
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-3 border-t border-hairline">
            <Link
              href="/dashboard/pemeriksaan"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
            >
              Batal
            </Link>
            <GlassButton
              type="submit"
              variant="primary"
              shape="rounded"
              disabled={isPending}
            >
              <Save className="w-4 h-4" />
              {isPending ? 'Menyimpan...' : 'Simpan'}
            </GlassButton>
          </div>
        </form>
      )}
    </div>
  );
}
