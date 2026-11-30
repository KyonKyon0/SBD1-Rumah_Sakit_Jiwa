'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  createStaffSchema,
  updateStaffSchema,
  type CreateStaffInput,
  type UpdateStaffInput,
} from '@/lib/validators/admin';
import type { ActionResult } from '@/types/clinical';

export async function createStaffAction(
  input: CreateStaffInput
): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = createStaffSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data akun tidak valid.',
    };
  }

  const linkedDoctorId =
    parsed.data.role === 'dokter' ? parsed.data.id_dr ?? null : null;

  try {
    const admin = createAdminClient();
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: parsed.data.email,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.data.full_name,
          role: parsed.data.role,
        },
      });

    if (createError || !created.user) {
      return {
        ok: false,
        error: mapDatabaseError(
          createError,
          'Gagal membuat akun pengguna baru.'
        ),
      };
    }

    const { error: profileError } = await admin.from('profiles').upsert(
      {
        id: created.user.id,
        full_name: parsed.data.full_name,
        role: parsed.data.role,
        id_dr: linkedDoctorId,
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      return {
        ok: false,
        error: mapDatabaseError(
          profileError,
          'Akun dibuat, namun gagal menyimpan profil peran.'
        ),
      };
    }

    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/admin/database');
    return { ok: true, data: { id: created.user.id } };
  } catch (err) {
    console.error('[createStaffAction]', err);
    return {
      ok: false,
      error: 'Layanan pembuatan akun sedang tidak tersedia. Silakan coba lagi.',
    };
  }
}

export async function updateStaffAction(
  input: UpdateStaffInput
): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = updateStaffSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? 'Data pembaruan akun tidak valid.',
    };
  }

  if (parsed.data.id === authResult.data.id && parsed.data.role !== 'admin') {
    return {
      ok: false,
      error:
        'Anda tidak dapat menurunkan peran akun administrator yang sedang aktif.',
    };
  }

  const linkedDoctorId =
    parsed.data.role === 'dokter' ? parsed.data.id_dr ?? null : null;

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from('profiles')
      .update({
        full_name: parsed.data.full_name,
        role: parsed.data.role,
        id_dr: linkedDoctorId,
      })
      .eq('id', parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: mapDatabaseError(error, 'Gagal memperbarui peran akun.'),
      };
    }

    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/admin/database');
    return { ok: true, data: { id: parsed.data.id } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memperbarui akun.',
    };
  }
}

export async function deleteStaffAction(
  userId: string
): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  if (userId === authResult.data.id) {
    return {
      ok: false,
      error:
        'Anda tidak dapat menghapus akun Anda sendiri yang sedang digunakan.',
    };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      return {
        ok: false,
        error: mapDatabaseError(error, 'Gagal menghapus akun pengguna.'),
      };
    }

    revalidatePath('/dashboard/admin');
    revalidatePath('/dashboard/admin/database');
    return { ok: true, data: { id: userId } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghapus akun pengguna.',
    };
  }
}
