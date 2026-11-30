'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil } from 'lucide-react';
import { updatePasienAction } from '@/actions/pasien';
import { toDateInputValue } from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import type { Pasien } from '@/types/clinical';

export function PasienDetailEditButton({ pasien }: { pasien: Pasien }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [nma, setNma] = useState(pasien.nma);
  const [tglLhr, setTglLhr] = useState(toDateInputValue(pasien.tgl_lhr));
  const [jnsKlmn, setJnsKlmn] = useState<'Laki-laki' | 'Perempuan'>(
    pasien.jns_klmn === 'Perempuan' ? 'Perempuan' : 'Laki-laki'
  );
  const [ktkWli, setKtkWli] = useState(pasien.ktk_wli ?? '');
  const [tglMsk, setTglMsk] = useState(toDateInputValue(pasien.tgl_msk));
  const [almt, setAlmt] = useState(pasien.almt ?? '');

  const inputClass =
    'w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const res = await updatePasienAction(pasien.id_psn, {
        nma,
        tgl_lhr: tglLhr,
        jns_klmn: jnsKlmn,
        ktk_wli: ktkWli,
        tgl_msk: tglMsk,
        almt,
      });
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setOpen(false);
      setToast({ type: 'success', text: 'Data pasien & wali diperbarui.' });
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setNma(pasien.nma);
          setTglLhr(toDateInputValue(pasien.tgl_lhr));
          setJnsKlmn(pasien.jns_klmn === 'Perempuan' ? 'Perempuan' : 'Laki-laki');
          setKtkWli(pasien.ktk_wli ?? '');
          setTglMsk(toDateInputValue(pasien.tgl_msk));
          setAlmt(pasien.almt ?? '');
          setOpen(true);
        }}
        className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-xs transition-all duration-150 cursor-pointer"
      >
        <Pencil className="w-3.5 h-3.5 text-clinical" />
        Ubah Data
      </button>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm">
          <Toast toast={toast} onDismiss={() => setToast(null)} />
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Ubah Data Pasien & Wali"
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
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={tglLhr}
                onChange={(e) => setTglLhr(e.target.value)}
                className={inputClass}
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
                className={inputClass}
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
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tanggal Masuk *
              </label>
              <input
                type="date"
                required
                value={tglMsk}
                onChange={(e) => setTglMsk(e.target.value)}
                className={inputClass}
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
              className="w-full px-3.5 py-2.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              onClick={() => setOpen(false)}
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
    </>
  );
}
