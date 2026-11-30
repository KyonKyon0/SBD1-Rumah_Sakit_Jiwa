'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Terjadi kesalahan aplikasi:', error);
  }, [error]);

  return (
    <main className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-surface border border-hairline rounded-[20px] p-6 text-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="mx-auto mb-3 w-11 h-11 rounded-2xl bg-[#FEE2E2] dark:bg-red-950/70 flex items-center justify-center text-[#B91C1C] dark:text-red-300">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-bold tracking-tight text-ink">
          Terjadi Kendala
        </h1>
        <p className="mt-1 text-sm text-ink-muted leading-relaxed">
          Halaman tidak dapat ditampilkan saat ini. Silakan muat ulang atau kembali ke beranda.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <GlassButton variant="primary" onClick={() => reset()}>
            Coba Lagi
          </GlassButton>
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full text-sm font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
