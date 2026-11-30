import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LoginForm } from './LoginForm';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }

  return (
    <main className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-sm space-y-5 anim-enter">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo variant="full" size="md" priority />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-ink leading-snug">
              Sistem Informasi Pelayanan Medis, Tindakan Terapi &amp; Peresepan Klinis
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              Akses khusus staf internal (Admin, Dokter, Terapis)
            </p>
          </div>
        </div>

        <section className="bg-surface border border-hairline rounded-[20px] p-5 sm:p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
