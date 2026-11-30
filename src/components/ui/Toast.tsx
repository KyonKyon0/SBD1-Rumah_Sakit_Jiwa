'use client';

import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`anim-pop flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isSuccess
          ? 'bg-[#DCFCE7] border-green-200 text-[#15803D] dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-200'
          : 'bg-[#FEE2E2] border-red-200 text-[#B91C1C] dark:bg-red-950/90 dark:border-red-800 dark:text-red-200'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
        )}
        <span className="font-medium leading-relaxed">{toast.text}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup notifikasi"
        className="whitespace-nowrap shrink-0 p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
