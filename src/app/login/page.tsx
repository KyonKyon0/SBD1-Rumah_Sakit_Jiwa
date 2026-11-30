import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Activity, ShieldCheck, Stethoscope } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LoginForm } from './LoginForm';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }

  return (
    <main className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Hospital Visual Panel (Desktop) */}
      <section className="relative hidden lg:flex lg:col-span-7 flex-col justify-between p-8 xl:p-12 overflow-hidden bg-[#0B1120]">
        <Image
          src="/wallpaper-login.avif"
          alt="Lingkungan Pelayanan Klinis Rumah Sakit Jiwa"
          fill
          priority
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-[#0B1120]/50"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo variant="full" size="md" priority />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1120]/75 backdrop-blur-xl border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Portal Staf Internal
          </span>
        </div>

        <div className="relative z-10 max-w-xl rounded-[24px] bg-[#0B1120]/80 backdrop-blur-2xl border border-white/15 p-6 xl:p-7 text-white space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
            Klinik Rawat Jalan · Rumah Sakit Jiwa
          </p>
          <h1 className="text-2xl xl:text-[28px] font-bold tracking-tight leading-snug">
            Sistem Informasi Pelayanan Medis, Tindakan Terapi &amp; Peresepan Klinis
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-blue-300 shrink-0" />
              <span className="text-xs font-medium text-slate-100">
                Asesmen &amp; Diagnosa
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-xs font-medium text-slate-100">
                Terapi &amp; Progress
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs font-medium text-slate-100">
                Resep Obat Digital
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Clinical Sign-In Panel */}
      <section className="lg:col-span-5 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-10 bg-canvas">
        <div className="w-full max-w-[420px] space-y-5 anim-enter">
          {/* Mobile Compact Wallpaper Header */}
          <div className="lg:hidden relative h-40 rounded-[20px] overflow-hidden border border-hairline bg-[#0B1120]">
            <Image
              src="/wallpaper-login.avif"
              alt="Klinik Rumah Sakit Jiwa"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div
              className="absolute inset-0 bg-[#0B1120]/55"
              aria-hidden="true"
            />
            <div className="relative z-10 h-full p-4 flex flex-col justify-between">
              <div>
                <BrandLogo variant="full" size="sm" priority />
              </div>
              <p className="text-xs font-semibold text-white leading-snug">
                Sistem Informasi Pelayanan Medis &amp; Terapi Klinis
              </p>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-[24px] p-6 sm:p-7 shadow-[0_4px_20px_rgba(15,23,42,0.05)] space-y-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-clinical">
                Autentikasi Staf Klinis
              </p>
              <h2 className="text-xl font-bold tracking-tight text-ink">
                Masuk ke Sistem Klinik
              </h2>
              <p className="text-xs text-ink-muted leading-relaxed">
                Gunakan akun internal <strong>Admin</strong>, <strong>Dokter</strong>, atau <strong>Terapis</strong> untuk mengakses rekam medis pasien.
              </p>
            </div>

            <LoginForm />

            <div className="pt-3 border-t border-hairline text-[11px] text-ink-muted leading-relaxed">
              Akses terbatas khusus staf internal Rumah Sakit Jiwa. Hubungi Staf Administrasi Medis apabila memerlukan pembuatan atau pemulihan akun.
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
