import Image from 'next/image';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import {
  formatNoRM,
  formatTanggal,
  formatTanggalPanjang,
  formatTanggalWaktu,
  hitungUsia,
} from '@/lib/format';
import { PrintActionBar } from '@/components/clinical/PrintActionBar';

interface ResepPrintExam {
  id_pmrks: number;
  tgl: string;
  dgns: string;
  cttn: string | null;
  psn: {
    id_psn: number;
    nma: string;
    tgl_lhr: string | null;
    jns_klmn: string | null;
    almt: string | null;
  } | null;
  dr: {
    nama: string;
    sps: string | null;
    no_str: string;
    no_telp: string | null;
  } | null;
  rsp: Array<{
    id_rsp: number;
    nm_obt: string;
    dss: string | null;
    ket: string | null;
  }>;
}

export default async function PrintResepPage({
  params,
}: {
  params: Promise<{ id_pmrks: string }>;
}) {
  await requireUser(['admin', 'dokter']);
  const { id_pmrks } = await params;
  const idPmrks = Number(id_pmrks);

  if (!Number.isInteger(idPmrks) || idPmrks <= 0) {
    notFound();
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('pmrks')
    .select(
      'id_pmrks, tgl, dgns, cttn, psn(id_psn, nma, tgl_lhr, jns_klmn, almt), dr(nama, sps, no_str, no_telp), rsp(id_rsp, nm_obt, dss, ket)'
    )
    .eq('id_pmrks', idPmrks)
    .maybeSingle();

  const exam = data as ResepPrintExam | null;
  if (!exam || !exam.psn) {
    notFound();
  }

  const backHref = '/dashboard/pemeriksaan';

  return (
    <div className="min-h-screen bg-canvas print:bg-white">
      <PrintActionBar
        backHref={backHref}
        title={`Salinan Resep #${exam.id_pmrks} — ${exam.psn.nma}`}
      />

      <article className="max-w-3xl mx-auto my-6 print:my-0 bg-white border border-slate-200 print:border-0 rounded-xl print:rounded-none p-8 sm:p-10 print:p-0 shadow-xs print:shadow-none space-y-6">
        {/* Kop Resep */}
        <header className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <Image
              src="/logo-rsj.png"
              alt="Logo Rumah Sakit Jiwa"
              width={991}
              height={351}
              className="h-10 w-auto object-contain"
              priority
            />
            <p className="text-xs font-bold uppercase tracking-widest text-[#0048AC]">
              Pelayanan Kesehatan Jiwa &amp; Terapi Rawat Jalan
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              SALINAN RESEP OBAT DIGITAL (APOTEK RS)
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Dokter: <span className="font-semibold text-slate-900">{exam.dr?.nama ?? '-'}</span>{' '}
              • No. STR: <span className="tabular-nums font-medium">{exam.dr?.no_str ?? '-'}</span>
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-600 tabular-nums">
            <p className="font-semibold text-slate-900">No. Resep: RX-{String(exam.id_pmrks).padStart(5, '0')}</p>
            <p>Tanggal: {formatTanggalWaktu(exam.tgl)}</p>
          </div>
        </header>

        {/* Data Pasien */}
        <section className="grid grid-cols-2 gap-4 text-sm border border-slate-200 rounded-lg p-4">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Nama Pasien
            </span>
            <p className="font-semibold text-slate-900">{exam.psn.nma}</p>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatNoRM(exam.psn.id_psn)}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Usia / Tanggal Lahir
            </span>
            <p className="text-slate-800 tabular-nums">
              {hitungUsia(exam.psn.tgl_lhr)} ({formatTanggal(exam.psn.tgl_lhr)})
            </p>
          </div>
          <div className="col-span-2">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Diagnosis Klinis
            </span>
            <p className="font-medium text-slate-800">{exam.dgns}</p>
          </div>
        </section>

        {/* Daftar R/ Obat */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1.5">
            Daftar Obat yang Diresepkan
          </h2>

          {exam.rsp.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Tidak terdapat item obat pada pemeriksaan ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {exam.rsp.map((item, idx) => (
                <div key={item.id_rsp} className="p-4 flex items-start gap-4">
                  <span className="text-lg font-bold italic text-[#0048AC] w-8 shrink-0 tabular-nums">
                    R/
                  </span>
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                      <p className="text-base font-bold text-slate-900">
                        {idx + 1}. {item.nm_obt}
                      </p>
                      <span className="text-sm font-semibold text-slate-800">
                        S. {item.dss ?? '-'}
                      </span>
                    </div>
                    {item.ket && (
                      <p className="text-xs text-slate-600">
                        Aturan / Keterangan: {item.ket}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {exam.cttn && (
          <section className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <span className="font-semibold text-slate-900">Catatan Dokter: </span>
            {exam.cttn}
          </section>
        )}

        {/* Tanda Tangan Dokter */}
        <footer className="pt-8 flex justify-between items-end gap-6 break-inside-avoid">
          <div className="text-xs text-slate-500">
            <p>Salinan resep sah dicetak dari sistem klinik.</p>
            <p className="tabular-nums">
              Tanggal Cetak: {formatTanggalPanjang(new Date().toISOString())}
            </p>
          </div>
          <div className="text-center text-xs text-slate-700 w-64">
            <p>Dokter Pemeriksa,</p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1.5">
              {exam.dr?.nama ?? 'Dokter Pemeriksa'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              STR: {exam.dr?.no_str ?? '-'}
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}
