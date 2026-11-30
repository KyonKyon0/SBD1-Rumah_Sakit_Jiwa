'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { mapDatabaseError } from '@/lib/errors';
import { loginSchema } from '@/lib/validators/auth';

export interface LoginFormState {
  error: string | null;
  email: string;
  attempt: number;
}

async function getRequestClientInfo() {
  const hdrs = await headers();
  let ip =
    hdrs.get('cf-connecting-ip') ??
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    hdrs.get('x-real-ip') ??
    '127.0.0.1';
  if (ip === '::1') ip = '127.0.0.1 (Local)';
  else if (ip.startsWith('::ffff:')) ip = ip.slice(7);

  const city = hdrs.get('cf-ipcity') ?? hdrs.get('x-vercel-ip-city') ?? '';
  const country = hdrs.get('cf-ipcountry') ?? hdrs.get('x-vercel-ip-country') ?? '';
  const decodedCity = city ? decodeURIComponent(city) : '';
  const locParts = [decodedCity, country].filter(Boolean);
  const location = locParts.length > 0 ? locParts.join(', ') : 'Jakarta, ID';
  const userAgent = hdrs.get('user-agent')?.slice(0, 300) ?? null;

  return { ip, location, userAgent };
}

async function recordLoginLog(params: {
  email: string;
  status: 'success' | 'failed';
  reason: string;
}): Promise<void> {
  try {
    const adminClient = createAdminClient();
    const { ip, location, userAgent } = await getRequestClientInfo();
    await adminClient.from('login_logs').insert({
      email: params.email.trim().slice(0, 255) || '(kosong)',
      status: params.status,
      reason: params.reason.slice(0, 500),
      ip_address: ip,
      location,
      user_agent: userAgent,
    });
  } catch {
    // Jangan gagalkan proses login bila tabel/env log belum siap
  }
}

async function verifyTurnstileToken(
  token: string,
  secret: string
): Promise<boolean> {
  if (!token || token.length > 2048) return false;

  const hdrs = await headers();
  const clientIp =
    hdrs.get('cf-connecting-ip') ??
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '';

  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? '')
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean)
  );

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (clientIp) body.set('remoteip', clientIp);

    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(10_000),
        body,
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    if (!data.success) return false;
    if (data.action && data.action !== 'login') return false;
    if (expectedHostnames.size > 0 && (!data.hostname || !expectedHostnames.has(data.hostname))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function loginFormAction(
  prevState: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const rawEmail = String(formData.get('email') ?? '');
  const rawPassword = String(formData.get('password') ?? '');
  const turnstileToken = String(formData.get('cf-turnstile-response') ?? '');
  const nextAttempt = prevState.attempt + 1;

  const turnstileSecret = process.env.TURNSTILE_SECRET;
  if (turnstileSecret) {
    const verified = await verifyTurnstileToken(turnstileToken, turnstileSecret);
    if (!verified) {
      await recordLoginLog({
        email: rawEmail,
        status: 'failed',
        reason: 'Verifikasi Cloudflare Turnstile gagal atau kedaluwarsa.',
      });
      return {
        error: 'Verifikasi keamanan Cloudflare gagal atau kedaluwarsa. Silakan coba lagi.',
        email: rawEmail.trim(),
        attempt: nextAttempt,
      };
    }
  }

  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
  });

  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'Data login tidak valid.';
    await recordLoginLog({
      email: rawEmail,
      status: 'failed',
      reason: msg,
    });
    return {
      error: msg,
      email: rawEmail.trim(),
      attempt: nextAttempt,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    console.error('[loginFormAction] signInWithPassword error:', error);
    const errText = mapDatabaseError(
      error,
      'Gagal masuk. Periksa kembali email dan kata sandi Anda.'
    );
    await recordLoginLog({
      email: parsed.data.email,
      status: 'failed',
      reason: errText,
    });
    return {
      error: errText,
      email: parsed.data.email,
      attempt: nextAttempt,
    };
  }

  await recordLoginLog({
    email: parsed.data.email,
    status: 'success',
    reason: 'Login berhasil',
  });

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
