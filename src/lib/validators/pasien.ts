import { z } from 'zod';

export const pasienSchema = z.object({
  nma: z
    .string()
    .trim()
    .min(2, 'Nama pasien minimal 2 karakter')
    .max(100, 'Nama pasien maksimal 100 karakter'),
  tgl_lhr: z
    .string()
    .trim()
    .optional()
    .or(z.literal('')),
  jns_klmn: z.enum(['Laki-laki', 'Perempuan'], {
    error: 'Jenis kelamin wajib dipilih',
  }),
  almt: z
    .string()
    .trim()
    .max(500, 'Alamat maksimal 500 karakter')
    .optional()
    .or(z.literal('')),
  ktk_wli: z
    .string()
    .trim()
    .max(20, 'Kontak wali maksimal 20 karakter')
    .optional()
    .or(z.literal('')),
  tgl_msk: z
    .string()
    .trim()
    .min(1, 'Tanggal masuk wajib diisi'),
});

export type PasienInput = z.infer<typeof pasienSchema>;
