import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import {
  LaporanClient,
  type DoctorRecapRow,
  type TherapyReportRow,
  type PrescriptionLogRow,
} from './LaporanClient';

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; tab?: string }>;
}) {
  const user = await requireUser();
  const { from = '', to = '', tab = 'pemeriksaan' } = await searchParams;

  const activeTab =
    tab === 'terapi' || tab === 'resep' ? tab : 'pemeriksaan';
  const canReadResep = user.role === 'admin' || user.role === 'dokter';
  const supabase = await createClient();

  let examQuery = canReadResep
    ? supabase
        .from('pmrks')
        .select('id_pmrks, id_dr, id_psn, tgl, dgns, dr(nama, sps, no_str), psn(nma)')
        .order('tgl', { ascending: false })
    : supabase
        .from('pmrks')
        .select('id_pmrks, id_dr, id_psn, tgl, dgns, psn(nma)')
        .order('tgl', { ascending: false });

  let therapyQuery = supabase
    .from('s_trp')
    .select('id_trp, id_psn, tgl, jns_trp, nm_trps, cat_prog, psn(nma)')
    .order('tgl', { ascending: false });

  if (from) {
    examQuery = examQuery.gte('tgl', `${from}T00:00:00+07:00`);
    therapyQuery = therapyQuery.gte('tgl', `${from}T00:00:00+07:00`);
  }
  if (to) {
    examQuery = examQuery.lte('tgl', `${to}T23:59:59+07:00`);
    therapyQuery = therapyQuery.lte('tgl', `${to}T23:59:59+07:00`);
  }

  const [examsRes, therapiesRes, resepRes] = await Promise.all([
    examQuery,
    therapyQuery,
    canReadResep
      ? supabase
          .from('rsp')
          .select(
            'id_rsp, id_pmrks, nm_obt, dss, ket, pmrks!inner(tgl, dgns, psn(nma), dr(nama))'
          )
          .order('id_rsp', { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  type RawExam = {
    id_pmrks: number;
    id_dr: number;
    id_psn: number;
    tgl: string;
    dgns: string;
    dr?: { nama: string; sps: string | null; no_str: string } | null;
    psn?: { nma: string } | null;
  };

  const exams = (examsRes.data ?? []) as RawExam[];

  const doctorMap = new Map<number, DoctorRecapRow>();
  for (const exam of exams) {
    const existing = doctorMap.get(exam.id_dr);
    if (existing) {
      existing.totalPemeriksaan += 1;
      existing.lastVisit =
        exam.tgl > existing.lastVisit ? exam.tgl : existing.lastVisit;
    } else {
      doctorMap.set(exam.id_dr, {
        id_dr: exam.id_dr,
        namaDokter: exam.dr?.nama ?? `Dokter #${exam.id_dr}`,
        spesialisasi: exam.dr?.sps ?? '-',
        noStr: exam.dr?.no_str ?? '-',
        totalPemeriksaan: 1,
        lastVisit: exam.tgl,
      });
    }
  }
  const doctorRecaps = Array.from(doctorMap.values()).sort(
    (a, b) => b.totalPemeriksaan - a.totalPemeriksaan
  );

  const therapyRows = (therapiesRes.data ?? []) as TherapyReportRow[];

  type RawResep = {
    id_rsp: number;
    id_pmrks: number;
    nm_obt: string;
    dss: string | null;
    ket: string | null;
    pmrks: {
      tgl: string;
      dgns: string;
      psn: { nma: string } | null;
      dr: { nama: string } | null;
    };
  };

  const rawReseps = (resepRes.data ?? []) as RawResep[];
  const filteredReseps: PrescriptionLogRow[] = rawReseps
    .filter((item) => {
      if (from && item.pmrks.tgl < `${from}T00:00:00`) return false;
      if (to && item.pmrks.tgl > `${to}T23:59:59`) return false;
      return true;
    })
    .map((item) => ({
      id_rsp: item.id_rsp,
      id_pmrks: item.id_pmrks,
      tgl: item.pmrks.tgl,
      pasien: item.pmrks.psn?.nma ?? '-',
      dokter: item.pmrks.dr?.nama ?? '-',
      nm_obt: item.nm_obt,
      dss: item.dss ?? '-',
      ket: item.ket ?? '-',
    }));

  return (
    <LaporanClient
      activeTab={activeTab}
      from={from}
      to={to}
      canReadResep={canReadResep}
      doctorRecaps={doctorRecaps}
      therapyRows={therapyRows}
      prescriptionRows={filteredReseps}
    />
  );
}
