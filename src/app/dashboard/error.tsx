'use client';

import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Kesalahan halaman dasbor:', error);
  }, [error]);

  return (
    <div className="bg-surface border border-hairline rounded-[20px] p-8 text-center max-w-lg mx-auto my-8">
      <div className="mx-auto mb-3 w-11 h-11 rounded-full bg-[#FEE2E2] dark:bg-red-950/70 border border-red-200 dark:border-red-800 flex items-center justify-center text-[#B91C1C] dark:text-red-300">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h2 className="text-lg font-semibold text-ink">
        Data Belum Dapat Dimuat
      </h2>
      <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
        Terjadi kendala sementara saat menyiapkan halaman ini. Silakan coba muat ulang.
      </p>
      <div className="mt-5">
        <GlassButton variant="primary" onClick={() => reset()}>
          Muat Ulang
        </GlassButton>
      </div>
    </div>
  );
}
