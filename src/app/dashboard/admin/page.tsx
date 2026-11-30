import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminStaffClient, type StaffRow } from './AdminStaffClient';

export default async function AdminPage() {
  const user = await requireUser(['admin']);
  if (user.isManagement) {
    redirect('/dashboard');
  }
  const supabase = await createClient();

  const [doctorsRes, profilesRes, logsRes] = await Promise.all([
    supabase
      .from('dr')
      .select('id_dr, nama, sps, no_str, no_telp')
      .order('nama', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, id_dr, created_at, dr(nama)')
      .order('created_at', { ascending: false }),
    supabase
      .from('login_logs')
      .select('id, email, status, reason, ip_address, location, user_agent, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  let emailByUserId: Record<string, string> = {};
  let serviceKeyMissing = false;

  try {
    const adminClient = createAdminClient();
    const { data: authList } = await adminClient.auth.admin.listUsers({
      perPage: 200,
    });
    if (authList?.users) {
      emailByUserId = Object.fromEntries(
        authList.users.map((u) => [u.id, u.email ?? '-'])
      );
    }
  } catch {
    serviceKeyMissing = true;
  }

  const staffRows: StaffRow[] = (profilesRes.data ?? []).map((p) => {
    const drInfo = p.dr as { nama: string } | null;
    return {
      id: p.id,
      email: emailByUserId[p.id] ?? (p.id === user.id ? user.email : '—'),
      full_name: p.full_name,
      role: p.role as StaffRow['role'],
      avatar_url: p.avatar_url ?? null,
      id_dr: p.id_dr,
      doctorName: drInfo?.nama ?? null,
      created_at: p.created_at,
    };
  });

  return (
    <AdminStaffClient
      currentUserId={user.id}
      staff={staffRows}
      doctors={doctorsRes.data ?? []}
      loginLogs={logsRes.data ?? []}
      serviceKeyMissing={serviceKeyMissing}
    />
  );
}
