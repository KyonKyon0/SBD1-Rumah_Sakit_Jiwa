'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft, Printer } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';

interface PrintActionBarProps {
  backHref?: string;
  title: string;
}

export function PrintActionBar({ backHref = '/dashboard', title }: PrintActionBarProps) {
  const router = useRouter();

  return (
    <div className="sticky top-0 z-30 bg-glass backdrop-blur-2xl backdrop-saturate-[180%] border-b border-glass-edge shadow-[0_8px_32px_rgba(15,23,42,0.08)] print:hidden">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => {
              if (backHref) {
                router.push(backHref);
              } else {
                router.back();
              }
            }}
          >
            <ChevronLeft className="w-4 h-4" />
            Kembali
          </GlassButton>
          <span className="text-sm font-semibold text-ink truncate">{title}</span>
        </div>

        <GlassButton variant="primary" size="sm" onClick={() => window.print()}>
          <Printer className="w-3.5 h-3.5" />
          Cetak
        </GlassButton>
      </div>
    </div>
  );
}
