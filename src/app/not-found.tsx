import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-canvas text-ink flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-surface border border-hairline rounded-[20px] p-6 text-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="mx-auto mb-3 w-11 h-11 rounded-2xl bg-recessed flex items-center justify-center text-clinical">
          <FileQuestion className="w-5 h-5" />
        </div>
        <h1 className="text-lg font-bold tracking-tight text-ink">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-1 text-sm text-ink-muted leading-relaxed">
          Data atau halaman yang Anda tuju tidak tersedia.
        </p>
        <div className="mt-5">
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150"
          >
            Kembali
          </Link>
        </div>
      </div>
    </main>
  );
}
