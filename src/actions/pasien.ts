'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { pasienSchema, type PasienInput } from '@/lib/validators/pasien';
import type { ActionResult, Pasien } from '@/types/clinical';

export async function createPasienAction(
  input: PasienInput
): Promise<ActionResult<Pasien>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = pasienSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data pasien tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('psn')
    .insert({
      nma: parsed.data.nma,
      tgl_lhr: parsed.data.tgl_lhr || null,
      jns_klmn: parsed.data.jns_klmn,
      almt: parsed.data.almt || null,
      ktk_wli: parsed.data.ktk_wli || null,
      tgl_msk: parsed.data.tgl_msk,
    })
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal mendaftarkan pasien baru.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pasien');
  revalidatePath('/dashboard/pemeriksaan/baru');
  revalidatePath('/dashboard/terapi');
  return { ok: true, data };
}

export async function updatePasienAction(
  idPsn: number,
  input: PasienInput
): Promise<ActionResult<Pasien>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = pasienSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data pasien tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('psn')
    .update({
      nma: parsed.data.nma,
      tgl_lhr: parsed.data.tgl_lhr || null,
      jns_klmn: parsed.data.jns_klmn,
      almt: parsed.data.almt || null,
      ktk_wli: parsed.data.ktk_wli || null,
      tgl_msk: parsed.data.tgl_msk,
    })
    .eq('id_psn', idPsn)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui data pasien.'),
    };
  }

  revalidatePath('/dashboard/pasien');
  revalidatePath(`/dashboard/pasien/${idPsn}`);
  return { ok: true, data };
}

export async function deletePasienAction(
  idPsn: number
): Promise<ActionResult<{ id_psn: number }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();
  const { error } = await supabase.from('psn').delete().eq('id_psn', idPsn);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menghapus data pasien.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pasien');
  return { ok: true, data: { id_psn: idPsn } };
}
