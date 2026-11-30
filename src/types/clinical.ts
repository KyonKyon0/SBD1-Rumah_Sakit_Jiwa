import type { Database } from './database.types';

export type UserRole = 'admin' | 'dokter' | 'terapis';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type Dokter = Database['public']['Tables']['dr']['Row'];
export type Pasien = Database['public']['Tables']['psn']['Row'];
export type Pemeriksaan = Database['public']['Tables']['pmrks']['Row'];
export type Terapi = Database['public']['Tables']['s_trp']['Row'];
export type Resep = Database['public']['Tables']['rsp']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];

export interface CurrentUserContext {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isManagement: boolean;
  idDr: number | null;
  avatarUrl: string | null;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Staf Administrasi Medis',
  dokter: 'Dokter',
  terapis: 'Terapis',
};

export function getRoleDisplayLabel(
  user: Pick<CurrentUserContext, 'role' | 'isManagement'>
): string {
  return user.isManagement ? 'Manajemen Klinik' : ROLE_LABELS[user.role];
}
