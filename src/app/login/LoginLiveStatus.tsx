'use client';

import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';

function formatJakartaClock(): string {
  const now = new Date();
  const dateStr = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${dateStr} | ${get('hour')}:${get('minute')}:${get('second')}`;
}

export function LoginLiveStatus({
  ip,
  location,
}: {
  ip: string;
  location: string;
}) {
  const [clock, setClock] = useState('');

  useEffect(() => {
    const update = () => setClock(formatJakartaClock());
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative z-10 w-fit max-w-sm rounded-2xl bg-[#0B1120]/75 backdrop-blur-xl border border-white/15 px-4 py-3 text-white space-y-1.5">
      <div className="flex items-center gap-2 text-xs text-slate-200 tabular-nums">
        <MapPin className="w-3.5 h-3.5 text-blue-300 shrink-0" />
        <span className="font-medium truncate">
          {ip} · {location}
        </span>
      </div>
      <div className="flex items-center gap-2 text-xs font-medium text-slate-200 tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          Connected
        </span>
        <span className="text-white/40">|</span>
        <span>{clock || 'Jakarta'}</span>
      </div>
    </div>
  );
}
