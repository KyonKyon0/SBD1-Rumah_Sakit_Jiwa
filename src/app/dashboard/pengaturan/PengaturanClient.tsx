'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  LogOut,
  Eye,
  EyeOff,
  Stethoscope,
} from 'lucide-react';
import { updateProfileNameAction } from '@/actions/profile';
import { logoutAction } from '@/actions/auth';
import { mapDatabaseError } from '@/lib/errors';
import { createClient } from '@/lib/supabase/client';
import { updatePasswordSchema } from '@/lib/validators/profile';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { AvatarUploader } from '@/components/ui/AvatarUploader';
import {
  FontScaleSegmentedControl,
  ThemeSegmentedControl,
} from '@/components/ui/ThemeProvider';
import { ROLE_LABELS, type CurrentUserContext, type UserRole } from '@/types/clinical';

const ROLE_TONE: Record<UserRole, BadgeTone> = {
  admin: 'info',
  dokter: 'success',
  terapis: 'warning',
};

export function PengaturanClient({
  user,
  linkedDoctor,
}: {
  user: CurrentUserContext;
  linkedDoctor: { nama: string; sps: string | null; no_str: string } | null;
}) {
  const router = useRouter();
  const [isPendingProfile, startProfileTransition] = useTransition();
  const [isPendingPassword, startPasswordTransition] = useTransition();

  const [fullName, setFullName] = useState(user.fullName);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleUpdateProfile = (event: FormEvent) => {
    event.preventDefault();
    setToast(null);
    startProfileTransition(async () => {
      const res = await updateProfileNameAction({ full_name: fullName });
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setToast({ type: 'success', text: 'Profil berhasil diperbarui.' });
      router.refresh();
    });
  };

  const handleUpdatePassword = (event: FormEvent) => {
    event.preventDefault();
    setToast(null);

    const parsed = updatePasswordSchema.safeParse({
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setToast({
        type: 'error',
        text: parsed.error.issues[0]?.message ?? 'Kata sandi baru tidak valid.',
      });
      return;
    }

    startPasswordTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (error) {
        setToast({
          type: 'error',
          text: mapDatabaseError(error, 'Gagal memperbarui kata sandi.'),
        });
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setToast({
        type: 'success',
        text: 'Kata sandi berhasil diperbarui.',
      });
    });
  };

  const inputClass =
    'w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 placeholder:text-ink-muted transition-colors duration-150 focus:outline-none';

  return (
    <div className="w-full space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">
          Akun
        </h1>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Compact Profile Summary + Integrated Avatar Upload */}
      <section className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <AvatarUploader
          userId={user.id}
          fullName={user.fullName}
          currentAvatarUrl={user.avatarUrl}
          onToast={setToast}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-base font-semibold text-ink truncate">
              {user.fullName}
            </p>
            <Badge tone={ROLE_TONE[user.role]} className="shrink-0">
              {ROLE_LABELS[user.role]}
            </Badge>
          </div>
          <p className="text-xs text-ink-muted truncate">{user.email}</p>
          {linkedDoctor && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-clinical">
              <Stethoscope className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {linkedDoctor.nama} ({linkedDoctor.no_str})
              </span>
            </p>
          )}
        </AvatarUploader>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="space-y-5">
          {/* TAMPILAN */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted px-1 mb-2">
          TAMPILAN
        </p>
        <div className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">
              Mode Warna Aplikasi
            </span>
            <span className="text-[11px] text-ink-muted">
              Sistem
            </span>
          </div>
          <ThemeSegmentedControl />

          <div className="pt-2 border-t border-hairline space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-secondary">
                Ukuran Teks
              </span>
              <span className="text-[11px] text-ink-muted">
                Otomatis tersimpan
              </span>
            </div>
            <FontScaleSegmentedControl />
          </div>
        </div>
      </section>

      {/* PROFIL */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted px-1 mb-2">
          PROFIL
        </p>
        <div className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <form onSubmit={handleUpdateProfile} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-fullname"
                className="block text-xs font-medium text-ink-secondary"
              >
                Nama Lengkap
              </label>
              <input
                id="profile-fullname"
                type="text"
                required
                maxLength={100}
                disabled={isPendingProfile}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap staf"
                className={inputClass}
              />
            </div>

            <div className="flex justify-end">
              <GlassButton
                type="submit"
                variant="primary"
                shape="rounded"
                disabled={isPendingProfile}
                className="w-full sm:w-auto"
              >
                {isPendingProfile ? 'Menyimpan...' : 'Simpan'}
              </GlassButton>
            </div>
          </form>
        </div>
      </section>
        </div>

        <div className="space-y-5">
      {/* KEAMANAN */}
      <section>
        <div className="flex items-center justify-between px-1 mb-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            KEAMANAN
          </p>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-ink cursor-pointer"
          >
            {showPasswords ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Sembunyikan
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Tampilkan
              </>
            )}
          </button>
        </div>
        <div className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <form onSubmit={handleUpdatePassword} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Kata Sandi Baru
                </label>
                <input
                  id="new-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  disabled={isPendingPassword}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 karakter"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Konfirmasi Sandi
                </label>
                <input
                  id="confirm-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  disabled={isPendingPassword}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi sandi"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <GlassButton
                type="submit"
                variant="secondary"
                shape="rounded"
                disabled={isPendingPassword}
                className="w-full sm:w-auto"
              >
                {isPendingPassword ? 'Memperbarui...' : 'Perbarui Sandi'}
              </GlassButton>
            </div>
          </form>
        </div>
      </section>

      {/* SISTEM */}
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted px-1 mb-2">
          SISTEM
        </p>
        <div className="bg-surface border border-hairline rounded-[20px] divide-y divide-black/[0.06] dark:divide-white/[0.08] shadow-[0_1px_4px_rgba(0,0,0,0.03)] overflow-hidden">
          {user.role === 'admin' && (
            <Link
              href="/dashboard/dokter"
              className="min-h-[48px] px-4 flex items-center justify-between hover:bg-recessed/60 transition-colors duration-150"
            >
              <span className="text-sm font-medium text-ink">
                Master Dokter
              </span>
              <ChevronRight className="w-4 h-4 text-ink-muted" />
            </Link>
          )}

          {(user.role === 'admin' || user.role === 'dokter') && (
            <Link
              href="/dashboard/laporan"
              className="min-h-[48px] px-4 flex items-center justify-between hover:bg-recessed/60 transition-colors duration-150"
            >
              <span className="text-sm font-medium text-ink">
                Laporan Klinis
              </span>
              <ChevronRight className="w-4 h-4 text-ink-muted" />
            </Link>
          )}

          {user.role === 'admin' && (
            <>
              {!user.isManagement && (
                <Link
                  href="/dashboard/admin"
                  className="min-h-[48px] px-4 flex items-center justify-between hover:bg-recessed/60 transition-colors duration-150"
                >
                  <span className="text-sm font-medium text-ink">
                    Kelola Staf
                  </span>
                  <ChevronRight className="w-4 h-4 text-ink-muted" />
                </Link>
              )}
              <Link
                href="/dashboard/admin/database"
                className="min-h-[48px] px-4 flex items-center justify-between hover:bg-recessed/60 transition-colors duration-150"
              >
                <span className="text-sm font-medium text-clinical">
                  Information &amp; Peta Relasi
                </span>
                <ChevronRight className="w-4 h-4 text-ink-muted" />
              </Link>
            </>
          )}
        </div>
      </section>
        </div>
      </div>

      {/* Keluar */}
      <form action={logoutAction}>
        <GlassButton
          type="submit"
          variant="danger"
          shape="rounded"
          className="w-full sm:w-auto"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </GlassButton>
      </form>
    </div>
  );
}
