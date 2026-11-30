'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/lib/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { dokterSchema } from '@/lib/validators/dokter';
import { pasienSchema } from '@/lib/validators/pasien';
import { terapiSchema } from '@/lib/validators/terapi';
import {
  pmrksDirectSchema,
  profileDirectUpdateSchema,
  rspDirectSchema,
  type DbTableName,
} from '@/lib/validators/database';
import type { ActionResult } from '@/types/clinical';

function revalidateAllClinicalRoutes() {
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/database');
  revalidatePath('/dashboard/dokter');
  revalidatePath('/dashboard/pasien');
  revalidatePath('/dashboard/pemeriksaan');
  revalidatePath('/dashboard/terapi');
  revalidatePath('/dashboard/laporan');
}

export interface DirectMutationPayload {
  table: DbTableName;
  id?: string | number;
  values: Record<string, string | number | null | undefined>;
}

export async function insertDatabaseRowAction(
  payload: DirectMutationPayload
): Promise<ActionResult<{ table: DbTableName }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();

  switch (payload.table) {
    case 'dr': {
      const parsed = dokterSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data dokter tidak valid.',
        };
      }
      const { error } = await supabase.from('dr').insert({
        nama: parsed.data.nama,
        sps: parsed.data.sps || null,
        no_str: parsed.data.no_str,
        no_telp: parsed.data.no_telp || null,
      });
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'psn': {
      const parsed = pasienSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data pasien tidak valid.',
        };
      }
      const { error } = await supabase.from('psn').insert({
        nma: parsed.data.nma,
        tgl_lhr: parsed.data.tgl_lhr || null,
        jns_klmn: parsed.data.jns_klmn,
        almt: parsed.data.almt || null,
        ktk_wli: parsed.data.ktk_wli || null,
        tgl_msk: parsed.data.tgl_msk,
      });
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'pmrks': {
      const parsed = pmrksDirectSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Data pemeriksaan tidak valid.',
        };
      }
      const { error } = await supabase.from('pmrks').insert({
        id_psn: parsed.data.id_psn,
        id_dr: parsed.data.id_dr,
        tgl: new Date(parsed.data.tgl).toISOString(),
        dgns: parsed.data.dgns,
        cttn: parsed.data.cttn || null,
      });
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 's_trp': {
      const parsed = terapiSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data terapi tidak valid.',
        };
      }
      const { error } = await supabase.from('s_trp').insert({
        id_psn: parsed.data.id_psn,
        tgl: new Date(parsed.data.tgl).toISOString(),
        jns_trp: parsed.data.jns_trp,
        nm_trps: parsed.data.nm_trps,
        cat_prog: parsed.data.cat_prog,
      });
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'rsp': {
      const parsed = rspDirectSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data resep tidak valid.',
        };
      }
      const { error } = await supabase.from('rsp').insert({
        id_pmrks: parsed.data.id_pmrks,
        nm_obt: parsed.data.nm_obt,
        dss: parsed.data.dss || null,
        ket: parsed.data.ket || null,
      });
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'profiles':
      return {
        ok: false,
        error:
          'Pembuatan akun baru harus dilakukan melalui menu Kelola Staf.',
      };
  }

  revalidateAllClinicalRoutes();
  return { ok: true, data: { table: payload.table } };
}

export async function updateDatabaseRowAction(
  payload: DirectMutationPayload
): Promise<ActionResult<{ table: DbTableName }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  if (payload.id === undefined || payload.id === null || payload.id === '') {
    return { ok: false, error: 'ID baris tidak ditemukan.' };
  }

  const supabase = await createClient();

  switch (payload.table) {
    case 'dr': {
      const parsed = dokterSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data dokter tidak valid.',
        };
      }
      const { error } = await supabase
        .from('dr')
        .update({
          nama: parsed.data.nama,
          sps: parsed.data.sps || null,
          no_str: parsed.data.no_str,
          no_telp: parsed.data.no_telp || null,
        })
        .eq('id_dr', Number(payload.id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'psn': {
      const parsed = pasienSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data pasien tidak valid.',
        };
      }
      const { error } = await supabase
        .from('psn')
        .update({
          nma: parsed.data.nma,
          tgl_lhr: parsed.data.tgl_lhr || null,
          jns_klmn: parsed.data.jns_klmn,
          almt: parsed.data.almt || null,
          ktk_wli: parsed.data.ktk_wli || null,
          tgl_msk: parsed.data.tgl_msk,
        })
        .eq('id_psn', Number(payload.id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'pmrks': {
      const parsed = pmrksDirectSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Data pemeriksaan tidak valid.',
        };
      }
      const { error } = await supabase
        .from('pmrks')
        .update({
          id_psn: parsed.data.id_psn,
          id_dr: parsed.data.id_dr,
          tgl: new Date(parsed.data.tgl).toISOString(),
          dgns: parsed.data.dgns,
          cttn: parsed.data.cttn || null,
        })
        .eq('id_pmrks', Number(payload.id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 's_trp': {
      const parsed = terapiSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data terapi tidak valid.',
        };
      }
      const { error } = await supabase
        .from('s_trp')
        .update({
          id_psn: parsed.data.id_psn,
          tgl: new Date(parsed.data.tgl).toISOString(),
          jns_trp: parsed.data.jns_trp,
          nm_trps: parsed.data.nm_trps,
          cat_prog: parsed.data.cat_prog,
        })
        .eq('id_trp', Number(payload.id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'rsp': {
      const parsed = rspDirectSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data resep tidak valid.',
        };
      }
      const { error } = await supabase
        .from('rsp')
        .update({
          id_pmrks: parsed.data.id_pmrks,
          nm_obt: parsed.data.nm_obt,
          dss: parsed.data.dss || null,
          ket: parsed.data.ket || null,
        })
        .eq('id_rsp', Number(payload.id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }

    case 'profiles': {
      const targetId = String(payload.id);
      const parsed = profileDirectUpdateSchema.safeParse(payload.values);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Data profil tidak valid.',
        };
      }
      if (targetId === authResult.data.id && parsed.data.role !== 'admin') {
        return {
          ok: false,
          error:
            'Anda tidak dapat menurunkan peran akun administrator yang sedang aktif.',
        };
      }
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: parsed.data.full_name,
          role: parsed.data.role,
          id_dr: parsed.data.role === 'dokter' ? parsed.data.id_dr ?? null : null,
        })
        .eq('id', targetId);
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
  }

  revalidateAllClinicalRoutes();
  return { ok: true, data: { table: payload.table } };
}

export async function deleteDatabaseRowAction(
  table: DbTableName,
  id: string | number
): Promise<ActionResult<{ table: DbTableName }>> {
  const authResult = await requireActionUser(['admin']);
  if (!authResult.ok) return authResult;

  const supabase = await createClient();

  switch (table) {
    case 'dr': {
      const { error } = await supabase
        .from('dr')
        .delete()
        .eq('id_dr', Number(id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
    case 'psn': {
      const { error } = await supabase
        .from('psn')
        .delete()
        .eq('id_psn', Number(id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
    case 'pmrks': {
      const { error } = await supabase
        .from('pmrks')
        .delete()
        .eq('id_pmrks', Number(id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
    case 's_trp': {
      const { error } = await supabase
        .from('s_trp')
        .delete()
        .eq('id_trp', Number(id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
    case 'rsp': {
      const { error } = await supabase
        .from('rsp')
        .delete()
        .eq('id_rsp', Number(id));
      if (error) return { ok: false, error: mapDatabaseError(error) };
      break;
    }
    case 'profiles':
      return {
        ok: false,
        error:
          'Penghapusan akun pengguna harus dilakukan melalui menu Kelola Staf.',
      };
  }

  revalidateAllClinicalRoutes();
  return { ok: true, data: { table } };
}
