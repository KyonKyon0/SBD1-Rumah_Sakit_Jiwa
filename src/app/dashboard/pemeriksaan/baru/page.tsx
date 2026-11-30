import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PemeriksaanBaruForm } from './PemeriksaanBaruForm';

export default async function PemeriksaanBaruPage({
  searchParams,
}: {
  searchParams: Promise<{ psn?: string }>;
}) {
  const user = await requireUser(['admin', 'dokter']);
  if (user.isManagement) {
    redirect('/dashboard/pemeriksaan');
  }
  const { psn = '' } = await searchParams;

  const supabase = await createClient();
  const [patientsRes, doctorsRes] = await Promise.all([
    supabase
      .from('psn')
      .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
      .order('nma', { ascending: true }),
    supabase
      .from('dr')
      .select('id_dr, nama, sps, no_str, no_telp')
      .order('nama', { ascending: true }),
  ]);

  const initialPasienId = Number(psn) > 0 ? Number(psn) : undefined;

  return (
    <PemeriksaanBaruForm
      patients={patientsRes.data ?? []}
      doctors={doctorsRes.data ?? []}
      lockedDoctorId={user.role === 'dokter' ? user.idDr : null}
      initialPasienId={initialPasienId}
    />
  );
}
