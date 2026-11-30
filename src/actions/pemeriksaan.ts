'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import {
  pemeriksaanResepSchema,
  pemeriksaanUpdateSchema,
  type PemeriksaanResepInput,
  type PemeriksaanUpdateInput,
} from '@/lib/validators/pemeriksaan';
import type { ActionResult } from '@/types/clinical';

export async function createPemeriksaanWithResepAction(
  input: PemeriksaanResepInput
): Promise<ActionResult<{ id_pmrks: number }>> {
  const authResult = await requireActionUser(['admin', 'dokter']);
  if (!authResult.ok) return authResult;

  const parsed = pemeriksaanResepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data pemeriksaan tidak valid.',
    };
  }

  const effectiveDoctorId =
    authResult.data.role === 'dokter' && authResult.data.idDr !== null
      ? authResult.data.idDr
      : parsed.data.id_dr;

  const isoDate = new Date(parsed.data.tgl).toISOString();
  const cleanResep = parsed.data.resep.map((item) => ({
    nm_obt: item.nm_obt,
    dss: item.dss ?? '',
    ket: item.ket ?? '',
  }));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_pemeriksaan_with_resep', {
    p_id_psn: parsed.data.id_psn,
    p_id_dr: effectiveDoctorId,
    p_tgl: isoDate,
    p_dgns: parsed.data.dgns,
    p_cttn: parsed.data.cttn ?? '',
    p_resep: cleanResep,
  });

  if (error || typeof data !== 'number') {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menyimpan pemeriksaan dan resep.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pemeriksaan');
  revalidatePath(`/dashboard/pasien/${parsed.data.id_psn}`);
  revalidatePath('/dashboard/laporan');
  return { ok: true, data: { id_pmrks: data } };
}

export async function updatePemeriksaanAction(
  input: PemeriksaanUpdateInput
): Promise<ActionResult<{ id_pmrks: number }>> {
  const authResult = await requireActionUser(['admin', 'dokter']);
  if (!authResult.ok) return authResult;

  const parsed = pemeriksaanUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data pembaruan tidak valid.',
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('pmrks')
    .update({
      dgns: parsed.data.dgns,
      cttn: parsed.data.cttn || null,
    })
    .eq('id_pmrks', parsed.data.id_pmrks);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal memperbarui catatan pemeriksaan.'),
    };
  }

  revalidatePath('/dashboard/pemeriksaan');
  revalidatePath('/dashboard/laporan');
  return { ok: true, data: { id_pmrks: parsed.data.id_pmrks } };
}

export async function deletePemeriksaanAction(
  idPmrks: number
): Promise<ActionResult<{ id_pmrks: number }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();
  const { error } = await supabase
    .from('pmrks')
    .delete()
    .eq('id_pmrks', idPmrks);

  if (error) {
    return {
      ok: false,
      error: mapDatabaseError(error, 'Gagal menghapus data pemeriksaan.'),
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/pemeriksaan');
  revalidatePath('/dashboard/laporan');
  return { ok: true, data: { id_pmrks: idPmrks } };
}
