import { z } from 'zod';

export const terapiSchema = z.object({
  id_psn: z.coerce.number().int().positive('Pasien wajib dipilih'),
  tgl: z.string().trim().min(1, 'Tanggal sesi terapi wajib diisi'),
  jns_trp: z
    .string()
    .trim()
    .min(2, 'Jenis terapi wajib diisi')
    .max(50, 'Jenis terapi maksimal 50 karakter'),
  nm_trps: z
    .string()
    .trim()
    .min(2, 'Nama terapis wajib diisi')
    .max(100, 'Nama terapis maksimal 100 karakter'),
  cat_prog: z
    .string()
    .trim()
    .min(2, 'Catatan perkembangan (progress note) wajib diisi')
    .max(2000, 'Catatan perkembangan terlalu panjang'),
});

export type TerapiInput = z.infer<typeof terapiSchema>;
