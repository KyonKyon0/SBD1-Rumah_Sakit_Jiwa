import Image from 'next/image';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { LoginForm } from './LoginForm';
import { LoginLiveStatus } from './LoginLiveStatus';

async function getVisitorMeta(): Promise<{ ip: string; location: string }> {
  const hdrs = await headers();
  let rawIp =
    hdrs.get('cf-connecting-ip') ??
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    hdrs.get('x-real-ip') ??
    '127.0.0.1';

  if (rawIp === '::1') {
    rawIp = '127.0.0.1 (Local)';
  } else if (rawIp.startsWith('::ffff:')) {
    rawIp = rawIp.slice(7);
  }

  const city =
    hdrs.get('cf-ipcity') ??
    hdrs.get('x-vercel-ip-city') ??
    '';
  const country =
    hdrs.get('cf-ipcountry') ??
    hdrs.get('x-vercel-ip-country') ??
    '';

  const decodedCity = city ? decodeURIComponent(city) : '';
  const locationParts = [decodedCity, country].filter(Boolean);
  const location =
    locationParts.length > 0 ? locationParts.join(', ') : 'Jakarta, ID';

  return { ip: rawIp, location };
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/dashboard');
  }

  const { ip, location } = await getVisitorMeta();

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
          className="absolute inset-0 bg-[#0B1120]/45"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center">
          <Image
            src="/logo-rsj.png"
            alt="Logo Rumah Sakit Jiwa"
            width={991}
            height={351}
            priority
            className="h-16 xl:h-20 w-auto object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          />
        </div>

        <LoginLiveStatus ip={ip} location={location} />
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
                <Image
                  src="/logo-rsj.png"
                  alt="Logo Rumah Sakit Jiwa"
                  width={991}
                  height={351}
                  priority
                  className="h-11 w-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                />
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
          </div>
        </div>
      </section>
    </main>
  );
}
