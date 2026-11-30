'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { updateProfileSchema, type UpdateProfileInput } from '@/lib/validators/profile';
import type { ActionResult } from '@/types/clinical';

export async function updateProfileNameAction(
  input: UpdateProfileInput
): Promise<ActionResult<{ full_name: string }>> {
  const authResult = await requireActionUser(undefined, { allowManagement: true });
  if (!authResult.ok) return authResult;

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Nama profil tidak valid.',
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: parsed.data.full_name })
    .eq('id', authResult.data.id);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui nama profil.'),
    };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/dashboard/pengaturan');
  return { ok: true, data: { full_name: parsed.data.full_name } };
}

export async function updateAvatarUrlAction(
  avatarUrl: string | null
): Promise<ActionResult<{ avatar_url: string | null }>> {
  const authResult = await requireActionUser(undefined, { allowManagement: true });
  if (!authResult.ok) return authResult;

  let cleanUrl: string | null = null;
  if (avatarUrl !== null) {
    const trimmed = avatarUrl.trim();
    const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
    const expectedPrefix = `${baseUrl}/storage/v1/object/public/avatars/${authResult.data.id}/`;
    if (!baseUrl || !trimmed.startsWith(expectedPrefix) || trimmed.length > 500) {
      return {
        ok: false,
        error: 'URL foto profil tidak valid untuk akun Anda.',
      };
    }
    cleanUrl = trimmed;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: cleanUrl })
    .eq('id', authResult.data.id);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui foto profil.'),
    };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/dashboard/pengaturan');
  revalidatePath('/dashboard/admin');
  return { ok: true, data: { avatar_url: cleanUrl } };
}
