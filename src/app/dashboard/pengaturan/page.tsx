import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { PengaturanClient } from './PengaturanClient';

export default async function PengaturanPage() {
  const user = await requireUser();
  const supabase = await createClient();

  let linkedDoctor: {
    nama: string;
    sps: string | null;
    no_str: string;
  } | null = null;

  if (user.idDr !== null) {
    const { data } = await supabase
      .from('dr')
      .select('nama, sps, no_str')
      .eq('id_dr', user.idDr)
      .maybeSingle();
    linkedDoctor = data ?? null;
  }

  return <PengaturanClient user={user} linkedDoctor={linkedDoctor} />;
}
