import Link from 'next/link';
import {
  Users,
  Stethoscope,
  Activity,
  Pill,
  Printer,
  Plus,
  FileBarChart2,
  ChevronRight,
  UserCog,
  ShieldCheck,
  Database,
} from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { formatTanggal, formatTanggalWaktu } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';

interface RecentExamRow {
  id_pmrks: number;
  id_psn: number;
  tgl: string;
  dgns: string;
  psn: { nma: string } | null;
  dr: { nama: string } | null;
}

interface RecentTherapyRow {
  id_trp: number;
  id_psn: number;
  tgl: string;
  jns_trp: string | null;
  nm_trps: string | null;
  cat_prog: string | null;
  psn: { nma: string } | null;
}

function getFirstName(fullName: string): string {
  const cleaned = fullName.trim();
  if (!cleaned) return 'Dokter';
  const parts = cleaned.split(/\s+/);
  if (/^(dr\.|ns\.)$/i.test(parts[0]) && parts[1]) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0];
}

function formatHeaderDate(): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const canReadResep = user.role === 'admin' || user.role === 'dokter';

  const [
    pasienCountRes,
    examTodayCountRes,
    therapyMonthCountRes,
    resepCountRes,
    recentExamsRes,
    recentTherapiesRes,
  ] = await Promise.all([
    supabase.from('psn').select('id_psn', { count: 'exact', head: true }),
    supabase
      .from('pmrks')
      .select('id_pmrks', { count: 'exact', head: true })
      .gte('tgl', startOfDay.toISOString()),
    supabase
      .from('s_trp')
      .select('id_trp', { count: 'exact', head: true })
      .gte('tgl', startOfMonth.toISOString()),
    canReadResep
      ? supabase.from('rsp').select('id_rsp', { count: 'exact', head: true })
      : Promise.resolve({ count: null }),
    supabase
      .from('pmrks')
      .select('id_pmrks, id_psn, tgl, dgns, psn(nma), dr(nama)')
      .order('tgl', { ascending: false })
      .limit(4),
    supabase
      .from('s_trp')
      .select('id_trp, id_psn, tgl, jns_trp, nm_trps, cat_prog, psn(nma)')
      .order('tgl', { ascending: false })
      .limit(4),
  ]);

  const totalPasien = pasienCountRes.count ?? 0;
  const totalPemeriksaanHariIni = examTodayCountRes.count ?? 0;
  const totalTerapiBulanIni = therapyMonthCountRes.count ?? 0;
  const totalResep = resepCountRes.count;

  const recentExams = (recentExamsRes.data ?? []) as RecentExamRow[];
  const recentTherapies = (recentTherapiesRes.data ?? []) as RecentTherapyRow[];
  const firstName = getFirstName(user.fullName);
  const todayLabel = formatHeaderDate();
  const isManagement = user.isManagement;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Human Greeting + Single Crisp Date Line */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink truncate">
              {isManagement ? 'Ringkasan Manajemen' : `Halo, ${firstName}`}
            </h1>
            {isManagement && (
              <Badge tone="info" className="shrink-0">
                Mode Pengawas (Read-Only)
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            {isManagement
              ? `${todayLabel} · Pemantauan kinerja pelayanan, utilisasi terapi & peresepan`
              : todayLabel}
          </p>
        </div>

        {isManagement ? (
          <Link
            href="/dashboard/laporan"
            className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            Buka Laporan
          </Link>
        ) : canReadResep ? (
          <Link
            href="/dashboard/pemeriksaan/baru"
            className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            Periksa
          </Link>
        ) : (
          <Link
            href="/dashboard/terapi"
            className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            Catat
          </Link>
        )}
      </div>

      {/* Apple Health 2x2 Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface border border-hairline rounded-[20px] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-transform duration-150 md:hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted leading-tight">
              Total Pasien
            </span>
            <span className="w-7 h-7 rounded-xl bg-recessed text-clinical flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {totalPasien}
          </p>
        </div>

        <div className="bg-surface border border-hairline rounded-[20px] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-transform duration-150 md:hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted leading-tight">
              Periksa Hari Ini
            </span>
            <span className="w-7 h-7 rounded-xl bg-recessed text-clinical flex items-center justify-center shrink-0">
              <Stethoscope className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {totalPemeriksaanHariIni}
          </p>
        </div>

        <div className="bg-surface border border-hairline rounded-[20px] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-transform duration-150 md:hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted leading-tight">
              Terapi Bulan Ini
            </span>
            <span className="w-7 h-7 rounded-xl bg-recessed text-[#B45309] dark:text-amber-400 flex items-center justify-center shrink-0">
              <Activity className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {totalTerapiBulanIni}
          </p>
        </div>

        <div className="bg-surface border border-hairline rounded-[20px] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-transform duration-150 md:hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted leading-tight">
              Total Resep
            </span>
            <span className="w-7 h-7 rounded-xl bg-recessed text-[#15803D] dark:text-emerald-200/90 flex items-center justify-center shrink-0">
              <Pill className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {totalResep !== null ? totalResep : '—'}
          </p>
        </div>
      </div>

      {/* Horizontal Quick Action Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {canReadResep && !isManagement && (
          <Link
            href="/dashboard/pemeriksaan/baru"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            Periksa
          </Link>
        )}
        <Link
          href="/dashboard/pasien"
          className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
        >
          <Users className="w-3.5 h-3.5 text-ink-muted" />
          {user.role === 'terapis'
            ? 'Pasien (Rujukan)'
            : isManagement
            ? 'Data Pasien (Read-Only)'
            : 'Pasien & Wali'}
        </Link>
        {user.role === 'admin' && (
          <Link
            href="/dashboard/dokter"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            <UserCog className="w-3.5 h-3.5 text-ink-muted" />
            {isManagement ? 'Data Dokter (Read-Only)' : 'Dokter'}
          </Link>
        )}
        {(user.role === 'admin' || user.role === 'terapis') && (
          <Link
            href="/dashboard/terapi"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            <Plus className="w-3.5 h-3.5 text-ink-muted" />
            {isManagement ? 'Pantau Terapi' : 'Terapi'}
          </Link>
        )}
        {(user.role === 'admin' || user.role === 'dokter') && (
          <Link
            href="/dashboard/laporan"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            <FileBarChart2 className="w-3.5 h-3.5 text-ink-muted" />
            Laporan
          </Link>
        )}
        {user.role === 'admin' && !isManagement && (
          <>
            <Link
              href="/dashboard/admin"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-ink-muted" />
              Kelola Akun
            </Link>
            <Link
              href="/dashboard/admin/database?tab=browser"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
            >
              <Database className="w-3.5 h-3.5 text-clinical" />
              Edit Semua Data
            </Link>
          </>
        )}
        {isManagement && (
          <Link
            href="/dashboard/admin/database"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            <Database className="w-3.5 h-3.5 text-clinical" />
            Information &amp; ERD
          </Link>
        )}
      </div>

      {/* Grouped Activity Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Pemeriksaan Terbaru
            </h2>
            <Link
              href="/dashboard/pemeriksaan"
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-clinical hover:underline"
            >
              Semua
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-surface border border-hairline rounded-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.03)] divide-y divide-black/[0.05] dark:divide-white/[0.08] overflow-hidden">
            {recentExams.length === 0 ? (
              <p className="text-sm text-ink-muted px-4 py-4">
                Belum ada pemeriksaan.
              </p>
            ) : (
              recentExams.map((exam) => (
                <div key={exam.id_pmrks} className="px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/dashboard/pasien/${exam.id_psn}`}
                      className="text-sm font-semibold text-ink hover:text-clinical min-w-0 truncate"
                    >
                      {exam.psn?.nma ?? `Pasien #${exam.id_psn}`}
                    </Link>
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      {formatTanggal(exam.tgl)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary line-clamp-1">{exam.dgns}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-ink-muted truncate">
                      {exam.dr?.nama ?? 'Dokter'}
                    </span>
                    {canReadResep && (
                      <Link
                        href={`/print/resep/${exam.id_pmrks}`}
                        className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-clinical hover:underline"
                      >
                        <Printer className="w-3 h-3" />
                        Resep
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Terapi Terbaru
            </h2>
            <Link
              href="/dashboard/terapi"
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-clinical hover:underline"
            >
              Semua
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-surface border border-hairline rounded-[20px] shadow-[0_2px_10px_rgba(15,23,42,0.03)] divide-y divide-black/[0.05] dark:divide-white/[0.08] overflow-hidden">
            {recentTherapies.length === 0 ? (
              <p className="text-sm text-ink-muted px-4 py-4">
                Belum ada sesi terapi.
              </p>
            ) : (
              recentTherapies.map((trp) => (
                <div key={trp.id_trp} className="px-4 py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/dashboard/pasien/${trp.id_psn}?tab=terapi`}
                      className="text-sm font-semibold text-ink hover:text-clinical min-w-0 truncate"
                    >
                      {trp.psn?.nma ?? `Pasien #${trp.id_psn}`}
                    </Link>
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      {formatTanggalWaktu(trp.tgl)}
                    </span>
                  </div>
                  <div>
                    <Badge tone="warning" className="max-w-full truncate">
                      {trp.jns_trp ?? 'Terapi'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-ink-secondary line-clamp-1 min-w-0">
                      {trp.cat_prog ?? '-'}
                    </p>
                    <Link
                      href={`/print/terapi/${trp.id_psn}`}
                      className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-clinical hover:underline"
                    >
                      <Printer className="w-3 h-3" />
                      Kartu
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
