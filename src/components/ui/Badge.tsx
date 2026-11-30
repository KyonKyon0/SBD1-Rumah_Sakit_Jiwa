import type { ReactNode } from 'react';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    'text-[#15803D] bg-[#DCFCE7] border-green-200/70 dark:text-emerald-200 dark:bg-emerald-950/70 dark:border-white/10',
  warning:
    'text-[#B45309] bg-[#FEF3C7] border-amber-200/70 dark:text-amber-200 dark:bg-amber-950/70 dark:border-white/10',
  danger:
    'text-[#B91C1C] bg-[#FEE2E2] border-red-200/70 dark:text-red-200 dark:bg-red-950/70 dark:border-white/10',
  info: 'text-[#0048AC] bg-blue-50/90 border-blue-200/70 dark:text-blue-200 dark:bg-blue-950/70 dark:border-white/10',
  neutral: 'text-ink-secondary bg-recessed border-hairline',
};

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
