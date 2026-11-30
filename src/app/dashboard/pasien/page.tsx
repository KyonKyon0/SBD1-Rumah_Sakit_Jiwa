import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PasienClient } from './PasienClient';

export default async function PasienPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q = '' } = await searchParams;
  const trimmed = q.trim();

  const supabase = await createClient();
  let query = supabase
    .from('psn')
    .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
    .order('id_psn', { ascending: false });

  if (trimmed) {
    query = query.or(
      `nma.ilike.%${trimmed}%,almt.ilike.%${trimmed}%,ktk_wli.ilike.%${trimmed}%`
    );
  }

  const { data: patients } = await query;

  return (
    <PasienClient
      patients={patients ?? []}
      initialQuery={trimmed}
      canEdit={user.role === 'admin' && !user.isManagement}
    />
  );
}
