import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { DB_TABLE_NAMES, type DbTableName } from '@/lib/validators/database';
import { DatabaseStudioClient } from './DatabaseStudioClient';

function parseTable(raw: string | undefined): DbTableName {
  if (raw && (DB_TABLE_NAMES as readonly string[]).includes(raw)) {
    return raw as DbTableName;
  }
  return 'psn';
}

export default async function AdminDatabasePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; table?: string }>;
}) {
  const user = await requireUser(['admin']);
  const { tab = 'erd', table } = await searchParams;
  const activeTab = !user.isManagement && tab === 'browser' ? 'browser' : 'erd';
  const activeTable = parseTable(table);

  const supabase = await createClient();

  const [drRes, psnRes, pmrksRes, sTrpRes, rspRes, profilesRes] =
    await Promise.all([
      supabase
        .from('dr')
        .select('id_dr, nama, sps, no_str, no_telp')
        .order('id_dr', { ascending: true }),
      supabase
        .from('psn')
        .select('id_psn, nma, tgl_lhr, jns_klmn, almt, ktk_wli, tgl_msk')
        .order('id_psn', { ascending: true }),
      supabase
        .from('pmrks')
        .select('id_pmrks, id_psn, id_dr, tgl, dgns, cttn')
        .order('id_pmrks', { ascending: false }),
      supabase
        .from('s_trp')
        .select('id_trp, id_psn, tgl, jns_trp, nm_trps, cat_prog')
        .order('id_trp', { ascending: false }),
      supabase
        .from('rsp')
        .select('id_rsp, id_pmrks, nm_obt, dss, ket')
        .order('id_rsp', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, full_name, role, avatar_url, id_dr, created_at')
        .order('created_at', { ascending: false }),
    ]);

  return (
    <DatabaseStudioClient
      currentUserId={user.id}
      initialTab={activeTab}
      initialTable={activeTable}
      readOnly={user.isManagement}
      dataset={{
        dr: drRes.data ?? [],
        psn: psnRes.data ?? [],
        pmrks: pmrksRes.data ?? [],
        s_trp: sTrpRes.data ?? [],
        rsp: rspRes.data ?? [],
        profiles: profilesRes.data ?? [],
      }}
    />
  );
}
