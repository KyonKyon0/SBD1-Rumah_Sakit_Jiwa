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

interface ResumeExamRow {
  id_pmrks: number;
  tgl: string;
  dgns: string;
  cttn: string | null;
  dr?: { nama: string; no_str: string } | null;
  rsp?: Array<{
    id_rsp: number;
    nm_obt: string;
    dss: string | null;
    ket: string | null;
  }>;
}

export default async function PrintResumePage({
  params,
}: {
  params: Promise<{ id_psn: string }>;
}) {
  const user = await requireUser();
  const { id_psn } = await params;
  const idPsn = Number(id_psn);

  if (!Number.isInteger(idPsn) || idPsn <= 0) {
    notFound();
  }

  const canReadResepAndDoctor =
    user.role === 'admin' || user.role === 'dokter';
  const supabase = await createClient();

  const { data: pasien } = await supabase
    .from('psn')
    .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
    .eq('id_psn', idPsn)
    .maybeSingle();

  if (!pasien) {
    notFound();
  }

  const [examsRes, therapiesRes] = await Promise.all([
    canReadResepAndDoctor
      ? supabase
          .from('pmrks')
          .select(
            'id_pmrks, tgl, dgns, cttn, dr(nama, no_str), rsp(id_rsp, nm_obt, dss, ket)'
          )
          .eq('id_psn', idPsn)
          .order('tgl', { ascending: false })
      : supabase
          .from('pmrks')
          .select('id_pmrks, tgl, dgns, cttn')
          .eq('id_psn', idPsn)
          .order('tgl', { ascending: false }),
    supabase
      .from('s_trp')
      .select('id_trp, tgl, jns_trp, nm_trps, cat_prog')
      .eq('id_psn', idPsn)
      .order('tgl', { ascending: false }),
  ]);

  const exams = (examsRes.data ?? []) as ResumeExamRow[];
  const therapies = therapiesRes.data ?? [];

  const backHref = `/dashboard/pasien/${pasien.id_psn}`;

  return (
    <div className="min-h-screen bg-canvas print:bg-white">
      <PrintActionBar
        backHref={backHref}
        title={`Resume Medis — ${pasien.nma}`}
      />

      <article className="max-w-4xl mx-auto my-6 print:my-0 bg-white border border-slate-200 print:border-0 rounded-xl print:rounded-none p-8 sm:p-10 print:p-0 shadow-xs print:shadow-none space-y-6">
        {/* Kop Klinik */}
        <header className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1.5">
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
              LEMBAR RESUME REKAM MEDIS PASIEN
            </h1>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-600 tabular-nums">
            <p className="font-semibold text-slate-900">
              No. RM: {formatNoRM(pasien.id_psn)}
            </p>
            <p>Dicetak: {formatTanggalPanjang(new Date().toISOString())}</p>
          </div>
        </header>

        {/* Identitas Pasien */}
        <section className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm border border-slate-200 rounded-lg p-4">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Nama Pasien
            </span>
            <p className="font-semibold text-slate-900">{pasien.nma}</p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Jenis Kelamin / Usia
            </span>
            <p className="text-slate-800 tabular-nums">
              {pasien.jns_klmn ?? '-'} / {hitungUsia(pasien.tgl_lhr)} (Lahir:{' '}
              {formatTanggal(pasien.tgl_lhr)})
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Kontak Wali
            </span>
            <p className="text-slate-800 tabular-nums">{pasien.ktk_wli ?? '-'}</p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Tanggal Masuk
            </span>
            <p className="text-slate-800 tabular-nums">
              {formatTanggal(pasien.tgl_msk)}
            </p>
          </div>
          <div className="col-span-2">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Alamat
            </span>
            <p className="text-slate-800">{pasien.almt ?? '-'}</p>
          </div>
        </section>

        {/* Riwayat Pemeriksaan Medis */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1.5">
            I. Riwayat Pemeriksaan Klinis &amp; Peresepan
          </h2>
          {exams.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada catatan pemeriksaan.</p>
          ) : (
            <div className="space-y-3">
              {exams.map((exam) => (
                <div
                  key={exam.id_pmrks}
                  className="border border-slate-200 rounded-lg p-3.5 space-y-1.5 break-inside-avoid"
                >
                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {formatTanggalWaktu(exam.tgl)} (#{exam.id_pmrks})
                    </span>
                    {exam.dr?.nama && (
                      <span>
                        {exam.dr.nama} ({exam.dr.no_str})
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    Diagnosis: {exam.dgns}
                  </p>
                  {exam.cttn && (
                    <p className="text-xs text-slate-700">Catatan: {exam.cttn}</p>
                  )}
                  {canReadResepAndDoctor && exam.rsp && exam.rsp.length > 0 && (
                    <div className="pt-1.5 text-xs text-slate-700">
                      <span className="font-semibold">Terapi Obat: </span>
                      {exam.rsp
                        .map(
                          (r) =>
                            `${r.nm_obt}${r.dss ? ` (${r.dss})` : ''}${
                              r.ket ? ` - ${r.ket}` : ''
                            }`
                        )
                        .join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Riwayat Terapi */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1.5">
            II. Ringkasan Tindakan &amp; Sesi Terapi
          </h2>
          {therapies.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada riwayat sesi terapi.</p>
          ) : (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-left">
                  <th className="py-2 pr-3 font-semibold text-slate-600">Waktu</th>
                  <th className="py-2 pr-3 font-semibold text-slate-600">Jenis Terapi</th>
                  <th className="py-2 pr-3 font-semibold text-slate-600">Terapis</th>
                  <th className="py-2 font-semibold text-slate-600">Progress Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {therapies.map((trp) => (
                  <tr key={trp.id_trp}>
                    <td className="py-2 pr-3 align-top tabular-nums whitespace-nowrap">
                      {formatTanggalWaktu(trp.tgl)}
                    </td>
                    <td className="py-2 pr-3 align-top font-semibold text-slate-800">
                      {trp.jns_trp ?? '-'}
                    </td>
                    <td className="py-2 pr-3 align-top">{trp.nm_trps ?? '-'}</td>
                    <td className="py-2 align-top text-slate-700">
                      {trp.cat_prog ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Tanda Tangan */}
        <footer className="pt-8 flex justify-end break-inside-avoid">
          <div className="text-center text-xs text-slate-700 w-64">
            <p>Mengetahui, Penanggung Jawab Rekam Medis</p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 border-t border-slate-400 pt-1.5">
              {user.fullName}
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}
