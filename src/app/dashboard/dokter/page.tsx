import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { DokterClient } from './DokterClient';

export default async function DokterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser(['admin', 'dokter']);
  const { q = '' } = await searchParams;
  const trimmed = q.trim();

  const supabase = await createClient();
  let query = supabase
    .from('dr')
    .select('id_dr, nama, sps, no_str, no_telp')
    .order('nama', { ascending: true });

  if (trimmed) {
    query = query.or(
      `nama.ilike.%${trimmed}%,sps.ilike.%${trimmed}%,no_str.ilike.%${trimmed}%`
    );
  }

  const { data: doctors } = await query;

  return (
    <DokterClient
      doctors={doctors ?? []}
      initialQuery={trimmed}
      canEdit={user.role === 'admin' && !user.isManagement}
    />
  );
}
