import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type {
  ActionResult,
  CurrentUserContext,
  UserRole,
} from '@/types/clinical';

const MANAGEMENT_EMAIL = 'manajemen.rsj@gmail.com';

function isValidRole(role: string | null | undefined): role is UserRole {
  return role === 'admin' || role === 'dokter' || role === 'terapis';
}

/**
 * Mengambil konteks staf internal yang sedang login beserta profil RBAC-nya.
 */
export async function getCurrentUser(): Promise<CurrentUserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, id_dr, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  const role: UserRole = isValidRole(profile?.role) ? profile.role : 'terapis';
  const email = user.email ?? '';
  const isManagement =
    role === 'admin' && email.toLowerCase() === MANAGEMENT_EMAIL;

  return {
    id: user.id,
    email,
    fullName:
      profile?.full_name ?? email.split('@')[0] ?? 'Staf Klinik',
    role,
    isManagement,
    idDr: profile?.id_dr ?? null,
    avatarUrl: profile?.avatar_url ?? null,
  };
}

/**
 * Memastikan Server Component diakses oleh staf terautentikasi dan sesuai peran.
 */
export async function requireUser(
  allowedRoles?: UserRole[]
): Promise<CurrentUserContext> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect('/dashboard');
  }
  return user;
}

/**
 * Memastikan Server Action dijalankan oleh staf terautentikasi dan sesuai peran.
 */
export async function requireActionUser(
  allowedRoles?: UserRole[],
  options?: { allowManagement?: boolean }
): Promise<ActionResult<CurrentUserContext>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      error: 'Akses ditolak. Peran Anda tidak diizinkan melakukan tindakan ini.',
    };
  }
  if (user.isManagement && !options?.allowManagement) {
    return {
      ok: false,
      error: 'Mode Pengawas (Read-Only): akun Manajemen tidak dapat mengubah atau menghapus data.',
    };
  }
  return { ok: true, data: user };
}
