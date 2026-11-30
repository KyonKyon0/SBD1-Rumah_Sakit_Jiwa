'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff, AlertCircle, LogIn } from 'lucide-react';
import { loginFormAction, type LoginFormState } from '@/actions/auth';
import { GlassButton } from '@/components/ui/GlassButton';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

const INITIAL_STATE: LoginFormState = {
  error: null,
  email: '',
  attempt: 0,
};

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginFormAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const inputClass =
    'w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 placeholder:text-ink-muted transition-colors duration-150 focus:outline-none';

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="anim-pop flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-800 bg-[#FEE2E2] dark:bg-red-950/70 px-3.5 py-2.5 text-xs sm:text-sm text-[#B91C1C] dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          defaultValue={state.email}
          placeholder="nama@klinik.id"
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
        >
          Kata Sandi
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={isPending}
            placeholder="Masukkan kata sandi"
            className={`${inputClass} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
            className="whitespace-nowrap shrink-0 absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {TURNSTILE_SITE_KEY && (
        <div className="pt-1">
          <input
            type="hidden"
            name="cf-turnstile-response"
            value={turnstileToken}
          />
          <TurnstileWidget
            siteKey={TURNSTILE_SITE_KEY}
            action="login"
            onTokenChange={setTurnstileToken}
            resetSignal={state.attempt}
          />
        </div>
      )}

      <GlassButton
        type="submit"
        variant="primary"
        shape="rounded"
        disabled={isPending || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}
        className="w-full mt-1"
      >
        <LogIn className="w-4 h-4" />
        {isPending ? 'Memeriksa...' : 'Masuk'}
      </GlassButton>
    </form>
  );
}
