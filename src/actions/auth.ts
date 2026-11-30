'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { mapDatabaseError } from '@/lib/errors';
import { loginSchema } from '@/lib/validators/auth';

export interface LoginFormState {
  error: string | null;
  email: string;
}

export async function loginFormAction(
  _prevState: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const rawEmail = String(formData.get('email') ?? '');
  const rawPassword = String(formData.get('password') ?? '');

  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? 'Data login tidak valid.',
      email: rawEmail.trim(),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    console.error('[loginFormAction] signInWithPassword error:', error);
    return {
      error: mapDatabaseError(
        error,
        'Gagal masuk. Periksa kembali email dan kata sandi Anda.'
      ),
      email: parsed.data.email,
    };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
