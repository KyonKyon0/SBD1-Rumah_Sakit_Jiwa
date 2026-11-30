import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

/**
 * Membuat Supabase Admin client (khusus Server Action admin dengan Service Role Key).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error('Layanan pengelolaan akun sedang tidak tersedia.');
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
