import { z } from 'zod';

export const resepItemSchema = z.object({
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

export const pemeriksaanResepSchema = z.object({
  id_psn: z.coerce.number().int().positive('Pasien wajib dipilih'),
  id_dr: z.coerce.number().int().positive('Dokter pemeriksa wajib dipilih'),
  tgl: z.string().trim().min(1, 'Tanggal pemeriksaan wajib diisi'),
  dgns: z
    .string()
    .trim()
    .min(3, 'Diagnosis klinis minimal 3 karakter')
    .max(2000, 'Diagnosis terlalu panjang'),
  cttn: z
    .string()
    .trim()
    .max(2000, 'Catatan klinis terlalu panjang')
    .optional()
    .or(z.literal('')),
  resep: z.array(resepItemSchema),
});

export const pemeriksaanUpdateSchema = z.object({
  id_pmrks: z.coerce.number().int().positive(),
  dgns: z
    .string()
    .trim()
    .min(3, 'Diagnosis klinis minimal 3 karakter')
    .max(2000, 'Diagnosis terlalu panjang'),
  cttn: z
    .string()
    .trim()
    .max(2000, 'Catatan klinis terlalu panjang')
    .optional()
    .or(z.literal('')),
});

export type ResepItemInput = z.infer<typeof resepItemSchema>;
export type PemeriksaanResepInput = z.infer<typeof pemeriksaanResepSchema>;
export type PemeriksaanUpdateInput = z.infer<typeof pemeriksaanUpdateSchema>;
