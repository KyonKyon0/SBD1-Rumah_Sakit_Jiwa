import { z } from 'zod';

export const DB_TABLE_NAMES = [
  'psn',
  'dr',
  'pmrks',
  's_trp',
  'rsp',
  'profiles',
] as const;

export type DbTableName = (typeof DB_TABLE_NAMES)[number];

export const rspDirectSchema = z.object({
  id_pmrks: z.coerce.number().int().positive('Pemeriksaan wajib dipilih'),
  nm_obt: z
    .string()
    .trim()
    .min(1, 'Nama obat wajib diisi')
    .max(100, 'Nama obat maksimal 100 karakter'),
  dss: z
    .string()
    .trim()
    .max(50, 'Dosis maksimal 50 karakter')
    .optional()
    .or(z.literal('')),
  ket: z
    .string()
    .trim()
    .max(100, 'Keterangan maksimal 100 karakter')
    .optional()
    .or(z.literal('')),
});

export const pmrksDirectSchema = z.object({
  id_psn: z.coerce.number().int().positive('Pasien wajib dipilih'),
  id_dr: z.coerce.number().int().positive('Dokter wajib dipilih'),
  tgl: z.string().trim().min(1, 'Tanggal pemeriksaan wajib diisi'),
  dgns: z
    .string()
    .trim()
    .min(2, 'Diagnosis minimal 2 karakter')
    .max(2000, 'Diagnosis terlalu panjang'),
  cttn: z
    .string()
    .trim()
    .max(2000, 'Catatan terlalu panjang')
    .optional()
    .or(z.literal('')),
});

export const profileDirectUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  role: z.enum(['admin', 'dokter', 'terapis'], {
    error: 'Peran wajib dipilih',
  }),
  id_dr: z.coerce.number().int().positive().nullable().optional(),
});
