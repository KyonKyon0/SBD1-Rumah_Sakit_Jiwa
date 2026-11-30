import { z } from 'zod';

export const createStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email wajib diisi')
    .email('Format email tidak valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  full_name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  role: z.enum(['admin', 'dokter', 'terapis'], {
    error: 'Peran staf wajib dipilih',
  }),
  id_dr: z.coerce.number().int().positive().nullable().optional(),
});

export const updateStaffSchema = z.object({
  id: z.string().uuid('ID akun tidak valid'),
  full_name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  role: z.enum(['admin', 'dokter', 'terapis'], {
    error: 'Peran staf wajib dipilih',
  }),
  id_dr: z.coerce.number().int().positive().nullable().optional(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
