'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'md:max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`anim-sheet w-full ${maxWidthClass} bg-elevated border border-hairline rounded-t-[28px] rounded-b-none md:rounded-[24px] max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden`}
      >
        {/* Mobile iOS Drag Handle */}
        <div className="md:hidden w-9 h-1 rounded-full bg-black/15 dark:bg-white/25 mx-auto mt-2.5 mb-1 shrink-0" />

        <div className="flex items-start justify-between gap-4 px-5 py-3.5 md:py-4 border-b border-hairline shrink-0">
          <div className="min-w-0">
            <h3 id="modal-title" className="text-base font-semibold text-ink truncate">
              {title}
            </h3>
            {description && (
              <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full bg-recessed text-ink-muted hover:text-ink transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 pb-safe">{children}</div>
      </div>
    </div>
  );
}
