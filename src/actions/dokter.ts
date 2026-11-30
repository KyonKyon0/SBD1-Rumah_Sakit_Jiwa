'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { dokterSchema, type DokterInput } from '@/lib/validators/dokter';
import type { ActionResult, Dokter } from '@/types/clinical';

export async function createDokterAction(
  input: DokterInput
): Promise<ActionResult<Dokter>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = dokterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data dokter tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('dr')
    .insert({
      nama: parsed.data.nama,
      sps: parsed.data.sps || null,
      no_str: parsed.data.no_str,
      no_telp: parsed.data.no_telp || null,
    })
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menambahkan data dokter.'),
    };
  }

  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/pemeriksaan/baru');
  return { ok: true, data };
}

export async function updateDokterAction(
  idDr: number,
  input: DokterInput
): Promise<ActionResult<Dokter>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const parsed = dokterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data dokter tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('dr')
    .update({
      nama: parsed.data.nama,
      sps: parsed.data.sps || null,
      no_str: parsed.data.no_str,
      no_telp: parsed.data.no_telp || null,
    })
    .eq('id_dr', idDr)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui data dokter.'),
    };
  }

  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/pemeriksaan');
  return { ok: true, data };
}

export async function deleteDokterAction(
  idDr: number
): Promise<ActionResult<{ id_dr: number }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();
  const { error } = await supabase.from('dr').delete().eq('id_dr', idDr);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menghapus data dokter.'),
    };
  }

  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/admin');
  return { ok: true, data: { id_dr: idDr } };
}
