'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { terapiSchema, type TerapiInput } from '@/lib/validators/terapi';
import type { ActionResult, Terapi } from '@/types/clinical';

export async function createTerapiAction(
  input: TerapiInput
): Promise<ActionResult<Terapi>> {
  const authResult = await requireActionUser(['admin', 'terapis']);
  if (!authResult.ok) return authResult;

  const parsed = terapiSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data sesi terapi tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('s_trp')
    .insert({
      id_psn: parsed.data.id_psn,
      tgl: new Date(parsed.data.tgl).toISOString(),
      jns_trp: parsed.data.jns_trp,
      nm_trps: parsed.data.nm_trps,
      cat_prog: parsed.data.cat_prog,
    })
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menyimpan sesi terapi.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/terapi');
  revalidatePath(`/dashboard/pasien/${parsed.data.id_psn}`);
  revalidatePath('/dashboard/laporan');
  return { ok: true, data };
}

export async function updateTerapiAction(
  idTrp: number,
  input: TerapiInput
): Promise<ActionResult<Terapi>> {
  const authResult = await requireActionUser(['admin', 'terapis']);
  if (!authResult.ok) return authResult;

  const parsed = terapiSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data sesi terapi tidak valid.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('s_trp')
    .update({
      id_psn: parsed.data.id_psn,
      tgl: new Date(parsed.data.tgl).toISOString(),
      jns_trp: parsed.data.jns_trp,
      nm_trps: parsed.data.nm_trps,
      cat_prog: parsed.data.cat_prog,
    })
    .eq('id_trp', idTrp)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui sesi terapi.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/terapi');
  revalidatePath(`/dashboard/pasien/${parsed.data.id_psn}`);
  revalidatePath('/dashboard/laporan');
  return { ok: true, data };
}

export async function deleteTerapiAction(
  idTrp: number
): Promise<ActionResult<{ id_trp: number }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();
  const { error } = await supabase.from('s_trp').delete().eq('id_trp', idTrp);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menghapus sesi terapi.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/terapi');
  revalidatePath('/dashboard/laporan');
  return { ok: true, data: { id_trp: idTrp } };
}
