import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Printer,
  Stethoscope,
  Activity,
  Phone,
  MapPin,
  Calendar,
  Pill,
  Plus,
} from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import {
  formatNoRM,
  formatTanggal,
  formatTanggalWaktu,
  hitungUsia,
} from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PasienDetailEditButton } from './PasienDetailEditButton';

interface ExamDetailRow {
  id_pmrks: number;
  tgl: string;
  dgns: string;
  cttn: string | null;
  dr?: { nama: string; sps: string | null } | null;
  rsp?: Array<{
    id_rsp: number;
    nm_obt: string;
    dss: string | null;
    ket: string | null;
  }>;
}

export default async function PasienDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { tab = 'pemeriksaan' } = await searchParams;
  const idPsn = Number(id);

  if (!Number.isInteger(idPsn) || idPsn <= 0) {
    notFound();
  }

  const activeTab = tab === 'terapi' ? 'terapi' : 'pemeriksaan';
  const canReadResepAndDoctor = user.role === 'admin' || user.role === 'dokter';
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
            'id_pmrks, tgl, dgns, cttn, dr(nama, sps), rsp(id_rsp, nm_obt, dss, ket)'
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

  const exams = (examsRes.data ?? []) as ExamDetailRow[];
  const therapies = therapiesRes.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink truncate">
            {pasien.nma}
          </h1>
          <Badge tone="info" className="tabular-nums shrink-0">
            {formatNoRM(pasien.id_psn)}
          </Badge>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {user.role === 'admin' && (
            <PasienDetailEditButton pasien={pasien} />
          )}
          <Link
            href={`/print/resume/${pasien.id_psn}`}
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
          >
            <Printer className="w-3.5 h-3.5 text-ink-muted" />
            Resume
          </Link>
          <Link
            href={`/print/terapi/${pasien.id_psn}`}
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.98] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-150"
          >
            <Printer className="w-3.5 h-3.5 text-ink-muted" />
            Kartu Terapi
          </Link>
          {canReadResepAndDoctor && (
            <Link
              href={`/dashboard/pemeriksaan/baru?psn=${pasien.id_psn}`}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.98] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
            >
              <Plus className="w-3.5 h-3.5" />
              Periksa
            </Link>
          )}
        </div>
      </div>

      <section className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Usia &amp; Gender
            </p>
            <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
              {hitungUsia(pasien.tgl_lhr)} • {pasien.jns_klmn ?? '-'}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {formatTanggal(pasien.tgl_lhr)}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
              <Phone className="w-3 h-3" />
              Kontak Wali
            </p>
            <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
              {pasien.ktk_wli ?? '-'}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Terdaftar
            </p>
            <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
              {formatTanggal(pasien.tgl_msk)}
            </p>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              Alamat
            </p>
            <p className="mt-1 text-xs sm:text-sm text-ink-secondary leading-relaxed">
              {pasien.almt ?? '-'}
            </p>
          </div>
        </div>
      </section>

      {/* Segmented Control Tabs */}
      <div className="grid grid-cols-2 p-1 bg-black/[0.06] dark:bg-white/[0.08] rounded-xl">
        <Link
          href={`/dashboard/pasien/${pasien.id_psn}?tab=pemeriksaan`}
          className={`whitespace-nowrap flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm transition-all duration-150 ${
            activeTab === 'pemeriksaan'
              ? 'bg-surface dark:bg-[#3A3A3C] text-ink font-semibold shadow-sm'
              : 'text-ink-secondary hover:text-ink font-medium'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5 shrink-0" />
          <span>Pemeriksaan ({exams.length})</span>
        </Link>
        <Link
          href={`/dashboard/pasien/${pasien.id_psn}?tab=terapi`}
          className={`whitespace-nowrap flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm transition-all duration-150 ${
            activeTab === 'terapi'
              ? 'bg-surface dark:bg-[#3A3A3C] text-ink font-semibold shadow-sm'
              : 'text-ink-secondary hover:text-ink font-medium'
          }`}
        >
          <Activity className="w-3.5 h-3.5 shrink-0" />
          <span>Terapi ({therapies.length})</span>
        </Link>
      </div>

      {activeTab === 'pemeriksaan' ? (
        exams.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="w-5 h-5" />}
            title="Belum ada pemeriksaan"
            description="Pasien ini belum memiliki catatan pemeriksaan medis."
          />
        ) : (
          <div className="space-y-3">
            {exams.map((exam) => {
              const prescriptions = exam.rsp ?? [];
              return (
                <article
                  key={exam.id_pmrks}
                  className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2.5 border-b border-hairline">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink-muted tabular-nums">
                        #{exam.id_pmrks} • {formatTanggalWaktu(exam.tgl)}
                      </p>
                      <h3 className="mt-0.5 text-sm sm:text-base font-semibold text-ink">
                        {exam.dgns}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {exam.dr?.nama && (
                        <Badge tone="info" className="max-w-[200px] truncate">
                          {exam.dr.nama}
                        </Badge>
                      )}
                      {canReadResepAndDoctor && (
                        <Link
                          href={`/print/resep/${exam.id_pmrks}`}
                          className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1 min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold bg-glass hover:bg-surface text-ink backdrop-blur-xl border border-hairline shadow-xs transition-all duration-150"
                        >
                          <Printer className="w-3 h-3 text-ink-muted" />
                          Resep
                        </Link>
                      )}
                    </div>
                  </div>

                  {exam.cttn && (
                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                      {exam.cttn}
                    </p>
                  )}

                  {canReadResepAndDoctor && (
                    <div className="rounded-xl bg-recessed p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5 text-clinical" />
                        Resep ({prescriptions.length})
                      </p>
                      {prescriptions.length === 0 ? (
                        <p className="text-xs text-ink-muted">Tanpa resep obat.</p>
                      ) : (
                        <ul className="space-y-1 text-xs sm:text-sm text-ink-secondary">
                          {prescriptions.map((item) => (
                            <li
                              key={item.id_rsp}
                              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 bg-surface border border-hairline rounded-lg px-3 py-1.5"
                            >
                              <span className="font-semibold text-ink">
                                {item.nm_obt}
                              </span>
                              <span className="text-xs text-ink-secondary">
                                {item.dss ?? '-'}
                                {item.ket ? ` — ${item.ket}` : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : therapies.length === 0 ? (
        <EmptyState
          icon={<Activity className="w-5 h-5" />}
          title="Belum ada sesi terapi"
          description="Pasien ini belum memiliki catatan sesi terapi."
        />
      ) : (
        <div className="bg-surface border border-hairline rounded-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.03)] divide-y divide-black/[0.05] dark:divide-white/[0.08] overflow-hidden">
          {therapies.map((trp) => (
            <article key={trp.id_trp} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink truncate">
                  {trp.nm_trps ?? '-'}
                </span>
                <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                  {formatTanggalWaktu(trp.tgl)}
                </span>
              </div>
              <div>
                <Badge tone="warning" className="max-w-full truncate">
                  {trp.jns_trp ?? 'Terapi'}
                </Badge>
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {trp.cat_prog ?? '-'}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
