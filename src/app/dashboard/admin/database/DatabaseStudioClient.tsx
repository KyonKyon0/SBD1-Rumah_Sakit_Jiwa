'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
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
  dataset,
}: {
  currentUserId: string;
  initialTab: 'erd' | 'browser';
  initialTable: DbTableName;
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
          Database &amp; ERD
        </h1>
      </div>

      {/* 2 iOS Segmented Control Tabs */}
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
          Peta Relasi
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

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {activeTab === 'erd' ? (
        <ErdDiagram counts={counts} onOpenTable={handleOpenTableFromErd} />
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
