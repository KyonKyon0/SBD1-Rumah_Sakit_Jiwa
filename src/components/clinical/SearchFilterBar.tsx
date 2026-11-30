'use client';

import { useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X, ArrowRight } from 'lucide-react';

interface SearchFilterBarProps {
  placeholder: string;
  initialQuery?: string;
}

export function SearchFilterBar({
  placeholder,
  initialQuery = '',
}: SearchFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);

  const applySearch = (nextQuery: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set('q', trimmed);
    } else {
      params.delete('q');
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    applySearch(query);
  };

  const handleReset = () => {
    setQuery('');
    applySearch('');
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="rounded-xl bg-surface border border-hairline flex items-center px-3 h-11 gap-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus-within:border-clinical/40 focus-within:ring-2 focus-within:ring-clinical/15">
        <Search className="w-4 h-4 text-ink-muted shrink-0 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 bg-transparent text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Hapus pencarian"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-recessed text-ink-muted hover:text-ink transition-colors duration-150 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Cari"
          className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.96] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}
