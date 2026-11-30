'use client';

import { useState } from 'react';
import Image from 'next/image';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CONFIG: Record<
  AvatarSize,
  { box: string; px: number; text: string }
> = {
  xs: { box: 'w-7 h-7', px: 28, text: 'text-[11px]' },
  sm: { box: 'w-8 h-8', px: 32, text: 'text-xs' },
  md: { box: 'w-10 h-10', px: 40, text: 'text-xs' },
  lg: { box: 'w-12 h-12', px: 48, text: 'text-sm' },
  xl: { box: 'w-16 h-16', px: 64, text: 'text-base' },
};

function computeInitials(name: string): string {
  const parts = name
    .trim()
    .replace(/^(dr\.|ns\.)\s+/i, '')
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
  className = '',
}: {
  name: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cfg = SIZE_CONFIG[size];
  const showImage = Boolean(avatarUrl && failedSrc !== avatarUrl);

  if (showImage && avatarUrl) {
    return (
      <span
        className={`relative inline-block rounded-full overflow-hidden bg-recessed shrink-0 border border-hairline ${cfg.box} ${className}`}
      >
        <Image
          src={avatarUrl}
          alt={name}
          width={cfg.px}
          height={cfg.px}
          sizes={`${cfg.px}px`}
          onError={() => setFailedSrc(avatarUrl)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-label={name}
      className={`rounded-full bg-slate-800 dark:bg-[#0048AC] text-white font-bold inline-flex items-center justify-center shrink-0 select-none ${cfg.box} ${cfg.text} ${className}`}
    >
      {computeInitials(name)}
    </span>
  );
}
