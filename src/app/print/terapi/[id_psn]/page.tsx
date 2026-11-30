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

export default async function PrintTerapiPage({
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

  const supabase = await createClient();
  const [pasienRes, therapiesRes] = await Promise.all([
    supabase
      .from('psn')
      .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
      .eq('id_psn', idPsn)
      .maybeSingle(),
    supabase
      .from('s_trp')
      .select('id_trp, tgl, jns_trp, nm_trps, cat_prog')
      .eq('id_psn', idPsn)
      .order('tgl', { ascending: true }),
  ]);

  const pasien = pasienRes.data;
  if (!pasien) {
    notFound();
  }

  const therapies = therapiesRes.data ?? [];

  const backHref = `/dashboard/pasien/${pasien.id_psn}?tab=terapi`;

  return (
    <div className="min-h-screen bg-canvas print:bg-white">
      <PrintActionBar
        backHref={backHref}
        title={`Kartu Kontrol Terapi — ${pasien.nma}`}
      />

      <article className="max-w-4xl mx-auto my-6 print:my-0 bg-white border border-slate-200 print:border-0 rounded-xl print:rounded-none p-8 sm:p-10 print:p-0 shadow-xs print:shadow-none space-y-6">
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
              KARTU KONTROL &amp; PROGRESS NOTE TERAPI PASIEN
            </h1>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-600 tabular-nums">
            <p className="font-semibold text-slate-900">
              No. RM: {formatNoRM(pasien.id_psn)}
            </p>
            <p>Dicetak: {formatTanggalPanjang(new Date().toISOString())}</p>
          </div>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm border border-slate-200 rounded-lg p-4">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Nama Pasien
            </span>
            <p className="font-semibold text-slate-900">{pasien.nma}</p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">
              Gender / Usia
            </span>
            <p className="text-slate-800 tabular-nums">
              {pasien.jns_klmn ?? '-'} / {hitungUsia(pasien.tgl_lhr)}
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
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1.5">
            Catatan Kronologis Sesi Terapi ({therapies.length} sesi)
          </h2>

          {therapies.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Belum ada sesi terapi yang tercatat untuk pasien ini.
            </p>
          ) : (
            <table className="w-full border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-left">
                  <th className="p-2.5 border-r border-slate-300 font-semibold text-slate-700 w-10">
                    No
                  </th>
                  <th className="p-2.5 border-r border-slate-300 font-semibold text-slate-700">
                    Tanggal &amp; Jam
                  </th>
                  <th className="p-2.5 border-r border-slate-300 font-semibold text-slate-700">
                    Jenis Tindakan Terapi
                  </th>
                  <th className="p-2.5 border-r border-slate-300 font-semibold text-slate-700">
                    Terapis
                  </th>
                  <th className="p-2.5 font-semibold text-slate-700">
                    Progress Note (Perkembangan)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {therapies.map((trp, index) => (
                  <tr key={trp.id_trp}>
                    <td className="p-2.5 border-r border-slate-300 align-top tabular-nums">
                      {index + 1}
                    </td>
                    <td className="p-2.5 border-r border-slate-300 align-top tabular-nums whitespace-nowrap">
                      {formatTanggalWaktu(trp.tgl)}
                    </td>
                    <td className="p-2.5 border-r border-slate-300 align-top font-semibold text-slate-900">
                      {trp.jns_trp ?? '-'}
                    </td>
                    <td className="p-2.5 border-r border-slate-300 align-top">
                      {trp.nm_trps ?? '-'}
                    </td>
                    <td className="p-2.5 align-top text-slate-800 leading-relaxed">
                      {trp.cat_prog ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <footer className="pt-8 flex justify-end break-inside-avoid">
          <div className="text-center text-xs text-slate-700 w-64">
            <p>Petugas / Terapis Penanggung Jawab,</p>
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
