import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { TerapiClient, type LatestDiagnosisInfo, type TerapiRow } from './TerapiClient';

export default async function TerapiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q = '' } = await searchParams;
  const trimmed = q.trim().toLowerCase();

  const supabase = await createClient();
  const [therapiesRes, patientsRes, examsRes] = await Promise.all([
    supabase
      .from('s_trp')
      .select('id_trp, id_psn, tgl, jns_trp, nm_trps, cat_prog, psn(nma)')
      .order('tgl', { ascending: false }),
    supabase
      .from('psn')
      .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
      .order('nma', { ascending: true }),
    supabase
      .from('pmrks')
      .select('id_psn, tgl, dgns, cttn')
      .order('tgl', { ascending: false }),
  ]);

  const latestDiagnosisByPatient: Record<number, LatestDiagnosisInfo> = {};
  for (const exam of examsRes.data ?? []) {
    if (!latestDiagnosisByPatient[exam.id_psn]) {
      latestDiagnosisByPatient[exam.id_psn] = {
        tgl: exam.tgl,
        dgns: exam.dgns,
        cttn: exam.cttn,
      };
    }
  }

  const allTherapies = (therapiesRes.data ?? []) as TerapiRow[];
  const filtered = trimmed
    ? allTherapies.filter((row) => {
        const patientName = row.psn?.nma?.toLowerCase() ?? '';
        const jenis = (row.jns_trp ?? '').toLowerCase();
        const terapis = (row.nm_trps ?? '').toLowerCase();
        const prog = (row.cat_prog ?? '').toLowerCase();
        return (
          patientName.includes(trimmed) ||
          jenis.includes(trimmed) ||
          terapis.includes(trimmed) ||
          prog.includes(trimmed)
        );
      })
    : allTherapies;

  return (
    <TerapiClient
      therapies={filtered}
      patients={patientsRes.data ?? []}
      latestDiagnoses={latestDiagnosisByPatient}
      initialQuery={q}
      role={user.role}
      readOnly={user.isManagement}
      defaultTherapistName={user.fullName}
    />
  );
}
