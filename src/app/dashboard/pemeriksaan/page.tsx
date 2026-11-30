import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PemeriksaanListClient, type PemeriksaanRow } from './PemeriksaanListClient';

export default async function PemeriksaanPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; from?: string; to?: string }>;
}) {
  const user = await requireUser();
  const { q = '', from = '', to = '' } = await searchParams;
  const trimmed = q.trim().toLowerCase();

  const canReadResepAndDoctor = user.role === 'admin' || user.role === 'dokter';
  const supabase = await createClient();

  let query = canReadResepAndDoctor
    ? supabase
        .from('pmrks')
        .select(
          'id_pmrks, id_psn, id_dr, tgl, dgns, cttn, psn(nma), dr(nama), rsp(id_rsp, nm_obt)'
        )
        .order('tgl', { ascending: false })
    : supabase
        .from('pmrks')
        .select('id_pmrks, id_psn, id_dr, tgl, dgns, cttn, psn(nma)')
        .order('tgl', { ascending: false });

  if (from) {
    query = query.gte('tgl', `${from}T00:00:00+07:00`);
  }
  if (to) {
    query = query.lte('tgl', `${to}T23:59:59+07:00`);
  }

  const { data } = await query;
  const allRows = (data ?? []) as PemeriksaanRow[];

  const filtered = trimmed
    ? allRows.filter((row) => {
        const patientName = row.psn?.nma?.toLowerCase() ?? '';
        const doctorName = row.dr?.nama?.toLowerCase() ?? '';
        const diagnosis = row.dgns.toLowerCase();
        return (
          patientName.includes(trimmed) ||
          doctorName.includes(trimmed) ||
          diagnosis.includes(trimmed)
        );
      })
    : allRows;

  return (
    <PemeriksaanListClient
      rows={filtered}
      initialQuery={q}
      initialFrom={from}
      initialTo={to}
      role={user.role}
      readOnly={user.isManagement}
    />
  );
}
