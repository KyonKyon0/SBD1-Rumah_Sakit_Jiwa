import { z } from 'zod';

export const dokterSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, 'Nama dokter minimal 2 karakter')
    .max(100, 'Nama dokter maksimal 100 karakter'),
  sps: z
    .string()
    .trim()
    .max(50, 'Spesialisasi maksimal 50 karakter')
    .optional()
    .or(z.literal('')),
  no_str: z
    .string()
    .trim()
    .min(3, 'Nomor STR wajib diisi (minimal 3 karakter)')
    .max(50, 'Nomor STR maksimal 50 karakter'),
  no_telp: z
    .string()
    .trim()
    .max(20, 'Nomor telepon maksimal 20 karakter')
    .optional()
    .or(z.literal('')),
});

export type DokterInput = z.infer<typeof dokterSchema>;
