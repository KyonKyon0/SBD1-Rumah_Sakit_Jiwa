import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type GlassButtonVariant = 'primary' | 'secondary' | 'danger';
export type GlassButtonSize = 'md' | 'sm';

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  shape?: 'pill' | 'rounded';
  children: ReactNode;
}

const VARIANT_CLASSES: Record<GlassButtonVariant, string> = {
  primary:
    'bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-2xl backdrop-saturate-[180%] border border-white/15 shadow-[0_4px_12px_rgba(15,23,42,0.12)]',
  secondary:
    'bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-2xl backdrop-saturate-[180%] border border-hairline shadow-[0_2px_8px_rgba(15,23,42,0.05)]',
  danger:
    'bg-red-700 hover:bg-red-800 active:scale-[0.97] text-white backdrop-blur-2xl backdrop-saturate-[180%] border border-white/15 shadow-[0_4px_12px_rgba(15,23,42,0.12)]',
};

const SIZE_CLASSES: Record<GlassButtonSize, string> = {
  md: 'min-h-[42px] px-4 py-2 text-sm',
  sm: 'min-h-[34px] px-3 py-1.5 text-xs',
};

export function GlassButton({
  variant = 'primary',
  size = 'md',
  shape = 'pill',
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}: GlassButtonProps) {
  const shapeClass = shape === 'rounded' ? 'rounded-xl' : 'rounded-full';

  return (
    <button
      type={type}
      disabled={disabled}
      className={`whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 font-semibold transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clinical/40 focus-visible:ring-offset-1 ${shapeClass} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
