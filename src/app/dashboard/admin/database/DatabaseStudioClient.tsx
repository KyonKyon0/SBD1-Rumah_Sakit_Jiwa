'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { Database, Layers, Users } from 'lucide-react';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import type { DbTableName } from '@/lib/validators/database';
import type { DatabaseDataset } from './tableConfig';

const ErdDiagram = dynamic(
  () => import('./ErdDiagram').then((mod) => mod.ErdDiagram),
  {
    loading: () => (
      <div className="h-64 rounded-[20px] bg-surface border border-hairline p-4" />
    ),
  }
);

const TableExplorer = dynamic(
  () => import('./TableExplorer').then((mod) => mod.TableExplorer),
  {
    loading: () => (
      <div className="h-64 rounded-[20px] bg-surface border border-hairline p-4" />
    ),
  }
);

export function DatabaseStudioClient({
  currentUserId,
  initialTab,
  initialTable,
  readOnly = false,
  dataset,
}: {
  currentUserId: string;
  initialTab: 'erd' | 'browser';
  initialTable: DbTableName;
  readOnly?: boolean;
  dataset: DatabaseDataset;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<'erd' | 'browser'>(initialTab);
  const [activeTable, setActiveTable] = useState<DbTableName>(initialTable);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const counts: Record<DbTableName, number> = {
    psn: dataset.psn.length,
    dr: dataset.dr.length,
    pmrks: dataset.pmrks.length,
    s_trp: dataset.s_trp.length,
    rsp: dataset.rsp.length,
    profiles: dataset.profiles.length,
  };

  const syncUrl = (nextTab: 'erd' | 'browser', nextTable: DbTableName) => {
    const params = new URLSearchParams();
    if (nextTab !== 'erd') params.set('tab', nextTab);
    if (nextTable !== 'psn') params.set('table', nextTable);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handleOpenTableFromErd = (table: DbTableName) => {
    setActiveTable(table);
    setActiveTab('browser');
    syncUrl('browser', table);
  };

  const handleTabChange = (nextTab: 'erd' | 'browser') => {
    setActiveTab(nextTab);
    syncUrl(nextTab, activeTable);
  };

  const handleTableChange = (nextTable: DbTableName) => {
    setActiveTable(nextTable);
    syncUrl(activeTab, nextTable);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">
          Information
        </h1>
      </div>

      {/* 2 iOS Segmented Control Tabs (hidden when readOnly Manajemen) */}
      {!readOnly && (
        <div className="grid grid-cols-2 p-1 bg-black/[0.06] dark:bg-white/[0.08] rounded-xl max-w-md">
          <button
            type="button"
            onClick={() => handleTabChange('erd')}
            className={`whitespace-nowrap py-2 px-3 rounded-lg text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
              activeTab === 'erd'
                ? 'bg-surface dark:bg-[#3A3A3C] text-ink font-semibold shadow-sm'
                : 'text-ink-muted hover:text-ink font-medium'
            }`}
          >
            Informasi &amp; Peta Relasi
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('browser')}
            className={`whitespace-nowrap py-2 px-3 rounded-lg text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
              activeTab === 'browser'
                ? 'bg-surface dark:bg-[#3A3A3C] text-ink font-semibold shadow-sm'
                : 'text-ink-muted hover:text-ink font-medium'
            }`}
          >
            Jelajah &amp; Edit DB
          </button>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {activeTab === 'erd' ? (
        <div className="space-y-5">
          {/* 1. Informasi Pembuat */}
          <section className="bg-surface border border-hairline rounded-[20px] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600/10 text-clinical">
                <Users className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Informasi Pembuat &amp; Proyek
                </h2>
                <p className="text-xs text-ink-muted">
                  Sistem Informasi Pelayanan Medis, Tindakan Terapi &amp; Peresepan Klinis (Klinik RSJ)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-recessed/70 border border-hairline px-3.5 py-2.5">
                <p className="text-sm font-semibold text-ink">
                  Oscar Victorious Putra Tambunan
                </p>
                <p className="text-xs text-ink-muted tabular-nums">NPM 51424063</p>
              </div>
              <div className="rounded-xl bg-recessed/70 border border-hairline px-3.5 py-2.5">
                <p className="text-sm font-semibold text-ink">Paskalia Melisa</p>
                <p className="text-xs text-ink-muted tabular-nums">NPM 51424068</p>
              </div>
              <div className="rounded-xl bg-recessed/70 border border-hairline px-3.5 py-2.5">
                <p className="text-sm font-semibold text-ink">Rangga Ho</p>
                <p className="text-xs text-ink-muted tabular-nums">NPM 51424167</p>
              </div>
            </div>
          </section>

          {/* 2. Penjelasan Arsitektur Sistem & Teknologi */}
          <section className="bg-surface border border-hairline rounded-[20px] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400">
                <Layers className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Arsitektur Sistem &amp; Teknologi
                </h2>
                <p className="text-xs text-ink-muted">
                  Ringkasan platform web, database, dan keamanan yang digunakan
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
              <p>
                Aplikasi web ini dibangun menggunakan <strong>Next.js 16 (App Router)</strong>,{' '}
                <strong>React 19</strong>, <strong>TypeScript (Strict Mode)</strong>,{' '}
                <strong>Tailwind CSS v4</strong>, dan <strong>Zod</strong> untuk validasi input.
                Seluruh halaman pelayanan dan pencetakan dokumen klinis berjalan di server dengan
                antarmuka responsif, dukungan tema Terang/Gelap/Sistem, serta pengaturan ukuran teks.
              </p>
              <p>
                Untuk penyimpanan dan pengelolaan data, sistem menggunakan{' '}
                <strong>PostgreSQL 17 melalui Supabase</strong> (Database Relasional, Supabase Auth,
                Row-Level Security, serta Supabase Storage). Basis data terdiri dari 5 tabel klinis
                inti (<code>dr</code>, <code>psn</code>, <code>pmrks</code>, <code>s_trp</code>,{' '}
                <code>rsp</code>) dan 1 tabel akun staf internal (<code>profiles</code>) dengan
                transaksi atomik untuk penyimpanan pemeriksaan sekaligus resep obat.
              </p>
              <p>
                Keamanan akses dilindungi oleh <strong>Cloudflare Turnstile</strong> pada halaman login
                dan pembatasan hak akses untuk <strong>3 peran staf internal</strong> (Admin, Dokter,
                dan Terapis), sedangkan Pasien serta Bagian Farmasi merupakan entitas luar tanpa akun
                login.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                'Next.js 16',
                'React 19',
                'TypeScript Strict',
                'Tailwind CSS v4',
                'Zod',
                'Supabase PostgreSQL 17',
                'Supabase Auth & RLS',
                'Cloudflare Turnstile',
              ].map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-recessed border border-hairline text-ink-secondary"
                >
                  <Database className="w-3 h-3 text-clinical" />
                  {tech}
                </span>
              ))}
            </div>
          </section>

          {/* 3. Peta Relasi (ERD Interaktif) di Paling Bawah */}
          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted px-1">
              Peta Relasi Basis Data (ERD)
            </h2>
            <ErdDiagram counts={counts} onOpenTable={handleOpenTableFromErd} />
          </div>
        </div>
      ) : (
        <TableExplorer
          currentUserId={currentUserId}
          activeTable={activeTable}
          onSelectTable={handleTableChange}
          dataset={dataset}
          onToast={setToast}
        />
      )}
    </div>
  );
}
