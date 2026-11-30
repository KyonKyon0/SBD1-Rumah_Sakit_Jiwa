'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Download, Printer, ShieldAlert } from 'lucide-react';
import { formatNoRM, formatTanggalWaktu } from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';

export interface DoctorRecapRow {
  id_dr: number;
  namaDokter: string;
  spesialisasi: string;
  noStr: string;
  totalPemeriksaan: number;
  lastVisit: string;
}

export interface TherapyReportRow {
  id_trp: number;
  id_psn: number;
  tgl: string;
  jns_trp: string | null;
  nm_trps: string | null;
  cat_prog: string | null;
  psn?: { nma: string } | null;
}

export interface PrescriptionLogRow {
  id_rsp: number;
  id_pmrks: number;
  tgl: string;
  pasien: string;
  dokter: string;
  nm_obt: string;
  dss: string;
  ket: string;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function LaporanClient({
  activeTab,
  from,
  to,
  canReadResep,
  doctorRecaps,
  therapyRows,
  prescriptionRows,
}: {
  activeTab: 'pemeriksaan' | 'terapi' | 'resep';
  from: string;
  to: string;
  canReadResep: boolean;
  doctorRecaps: DoctorRecapRow[];
  therapyRows: TherapyReportRow[];
  prescriptionRows: PrescriptionLogRow[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);

  const buildUrl = (nextTab: string, nextFrom: string, nextTo: string) => {
    const params = new URLSearchParams();
    if (nextTab !== 'pemeriksaan') params.set('tab', nextTab);
    if (nextFrom) params.set('from', nextFrom);
    if (nextTo) params.set('to', nextTo);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const handleFilterSubmit = (event: FormEvent) => {
    event.preventDefault();
    router.push(buildUrl(activeTab, fromDate, toDate));
  };

  const handleReset = () => {
    setFromDate('');
    setToDate('');
    router.push(buildUrl(activeTab, '', ''));
  };

  const handleExportCsv = () => {
    const suffix = fromDate || toDate ? `_${fromDate || 'awal'}_sd_${toDate || 'akhir'}` : '';
    if (activeTab === 'pemeriksaan') {
      downloadCsv(
        `rekap_pemeriksaan_dokter${suffix}.csv`,
        ['ID Dokter', 'Nama Dokter', 'Spesialisasi', 'No. STR', 'Jumlah Pemeriksaan', 'Kunjungan Terakhir'],
        doctorRecaps.map((r) => [
          r.id_dr,
          r.namaDokter,
          r.spesialisasi,
          r.noStr,
          r.totalPemeriksaan,
          formatTanggalWaktu(r.lastVisit),
        ])
      );
      return;
    }

    if (activeTab === 'terapi') {
      downloadCsv(
        `laporan_terapi_pasien${suffix}.csv`,
        ['ID Sesi', 'No. RM', 'Nama Pasien', 'Waktu Sesi', 'Jenis Terapi', 'Nama Terapis', 'Progress Note'],
        therapyRows.map((r) => [
          r.id_trp,
          formatNoRM(r.id_psn),
          r.psn?.nma ?? '-',
          formatTanggalWaktu(r.tgl),
          r.jns_trp ?? '-',
          r.nm_trps ?? '-',
          r.cat_prog ?? '-',
        ])
      );
      return;
    }

    downloadCsv(
      `log_peresepan_obat${suffix}.csv`,
      ['ID Resep', 'ID Pemeriksaan', 'Waktu', 'Nama Pasien', 'Dokter', 'Nama Obat', 'Dosis', 'Keterangan'],
      prescriptionRows.map((r) => [
        r.id_rsp,
        r.id_pmrks,
        formatTanggalWaktu(r.tgl),
        r.pasien,
        r.dokter,
        r.nm_obt,
        r.dss,
        r.ket,
      ])
    );
  };

  const doctorColumns: DataColumn<DoctorRecapRow>[] = [
    {
      key: 'namaDokter',
      header: 'Dokter',
      render: (row) => (
        <div>
          <p className="font-semibold text-ink">{row.namaDokter}</p>
          <p className="text-xs text-ink-muted tabular-nums">{row.noStr}</p>
        </div>
      ),
    },
    {
      key: 'spesialisasi',
      header: 'Spesialisasi',
      render: (row) => <Badge tone="info">{row.spesialisasi}</Badge>,
    },
    {
      key: 'totalPemeriksaan',
      header: 'Jumlah',
      render: (row) => (
        <span className="text-base font-bold text-ink tabular-nums">
          {row.totalPemeriksaan}
        </span>
      ),
    },
    {
      key: 'lastVisit',
      header: 'Terakhir',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">
          {formatTanggalWaktu(row.lastVisit)}
        </span>
      ),
    },
  ];

  const therapyColumns: DataColumn<TherapyReportRow>[] = [
    {
      key: 'tgl',
      header: 'Waktu',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">
          {formatTanggalWaktu(row.tgl)}
        </span>
      ),
    },
    {
      key: 'pasien',
      header: 'Pasien',
      render: (row) => (
        <div>
          <p className="font-semibold text-ink">{row.psn?.nma ?? '-'}</p>
          <p className="text-xs text-ink-muted tabular-nums">
            {formatNoRM(row.id_psn)}
          </p>
        </div>
      ),
    },
    {
      key: 'jns_trp',
      header: 'Jenis Terapi',
      render: (row) => (
        <Badge tone="warning" className="max-w-[200px] truncate">
          {row.jns_trp ?? '-'}
        </Badge>
      ),
    },
    {
      key: 'nm_trps',
      header: 'Terapis',
      render: (row) => <span className="text-ink-secondary">{row.nm_trps ?? '-'}</span>,
    },
    {
      key: 'cat_prog',
      header: 'Progress Note',
      render: (row) => (
        <p className="max-w-md text-sm text-ink-secondary">{row.cat_prog ?? '-'}</p>
      ),
    },
  ];

  const resepColumns: DataColumn<PrescriptionLogRow>[] = [
    {
      key: 'tgl',
      header: 'Tanggal',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">
          {formatTanggalWaktu(row.tgl)}
        </span>
      ),
    },
    {
      key: 'pasien',
      header: 'Pasien & Dokter',
      render: (row) => (
        <div>
          <p className="font-semibold text-ink">{row.pasien}</p>
          <p className="text-xs text-ink-muted">{row.dokter}</p>
        </div>
      ),
    },
    {
      key: 'nm_obt',
      header: 'Obat',
      render: (row) => (
        <span className="font-semibold text-clinical">{row.nm_obt}</span>
      ),
    },
    {
      key: 'dss',
      header: 'Dosis',
      render: (row) => <span className="text-ink-secondary">{row.dss}</span>,
    },
    {
      key: 'ket',
      header: 'Keterangan',
      render: (row) => <span className="text-ink-secondary">{row.ket}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header + Action Buttons */}
      <div className="flex items-center justify-between gap-3 print:hidden">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">
          Laporan
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <GlassButton variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5 text-ink-secondary" />
            Ekspor CSV
          </GlassButton>
          <GlassButton variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </GlassButton>
        </div>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-3 mb-4">
        <h1 className="text-xl font-bold text-ink">
          LAPORAN PELAYANAN KLINIK RAWAT JALAN
        </h1>
        <p className="text-xs text-ink-secondary mt-1">
          Periode: {from || 'Awal'} s/d {to || 'Sekarang'} •{' '}
          {activeTab === 'pemeriksaan'
            ? 'Dokter'
            : activeTab === 'terapi'
            ? 'Terapi'
            : 'Resep Obat'}
        </p>
      </div>

      {/* Side-by-Side Date Pickers */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-surface border border-hairline rounded-[20px] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5 sm:space-y-0 sm:flex sm:items-end sm:gap-2.5 print:hidden"
      >
        <div className="grid grid-cols-2 gap-2.5 flex-1">
          <div className="space-y-1">
            <label
              htmlFor="report-from"
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Dari
            </label>
            <input
              id="report-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full h-10 px-3 text-xs sm:text-sm text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="report-to"
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              Sampai
            </label>
            <input
              id="report-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full h-10 px-3 text-xs sm:text-sm text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <GlassButton
            type="submit"
            variant="primary"
            size="sm"
            shape="rounded"
            className="flex-1 sm:flex-none h-10 px-4"
          >
            Terapkan
          </GlassButton>
          {(from || to) && (
            <GlassButton
              type="button"
              variant="secondary"
              size="sm"
              shape="rounded"
              onClick={handleReset}
              className="h-10 px-3"
            >
              Reset
            </GlassButton>
          )}
        </div>
      </form>

      {/* Segmented Control */}
      <div className="grid grid-cols-3 p-1 bg-black/[0.06] dark:bg-white/[0.08] rounded-xl print:hidden">
        <Link
          href={buildUrl('pemeriksaan', from, to)}
          className={`whitespace-nowrap py-2 px-2 text-center rounded-lg text-xs sm:text-sm transition-all duration-150 truncate ${
            activeTab === 'pemeriksaan'
              ? 'bg-surface dark:bg-[#3A3A3C] text-ink shadow-sm font-semibold'
              : 'text-ink-secondary hover:text-ink font-medium'
          }`}
        >
          Dokter
        </Link>
        <Link
          href={buildUrl('terapi', from, to)}
          className={`whitespace-nowrap py-2 px-2 text-center rounded-lg text-xs sm:text-sm transition-all duration-150 truncate ${
            activeTab === 'terapi'
              ? 'bg-surface dark:bg-[#3A3A3C] text-ink shadow-sm font-semibold'
              : 'text-ink-secondary hover:text-ink font-medium'
          }`}
        >
          Terapi
        </Link>
        <Link
          href={buildUrl('resep', from, to)}
          className={`whitespace-nowrap py-2 px-2 text-center rounded-lg text-xs sm:text-sm transition-all duration-150 truncate ${
            activeTab === 'resep'
              ? 'bg-surface dark:bg-[#3A3A3C] text-ink shadow-sm font-semibold'
              : 'text-ink-secondary hover:text-ink font-medium'
          }`}
        >
          Resep
        </Link>
      </div>

      {activeTab === 'pemeriksaan' && (
        <ResponsiveDataView
          data={doctorRecaps}
          columns={doctorColumns}
          getRowKey={(row) => row.id_dr}
          emptyState={
            <EmptyState
              title="Belum ada data pemeriksaan"
              description="Ubah rentang tanggal atau catat pemeriksaan baru."
            />
          }
          renderMobileCard={(row) => (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink min-w-0 truncate">
                  {row.namaDokter}
                </p>
                <Badge tone="info" className="tabular-nums shrink-0">
                  {row.totalPemeriksaan}x
                </Badge>
              </div>
              <p className="text-xs text-ink-muted tabular-nums truncate">
                {row.noStr} • {formatTanggalWaktu(row.lastVisit)}
              </p>
            </div>
          )}
        />
      )}

      {activeTab === 'terapi' && (
        <ResponsiveDataView
          data={therapyRows}
          columns={therapyColumns}
          getRowKey={(row) => row.id_trp}
          emptyState={
            <EmptyState
              title="Belum ada data terapi"
              description="Ubah rentang tanggal atau catat sesi terapi baru."
            />
          }
          renderMobileCard={(row) => (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink min-w-0 truncate">
                  {row.psn?.nma ?? '-'}
                </p>
                <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                  {formatTanggalWaktu(row.tgl)}
                </span>
              </div>
              <div>
                <Badge tone="warning" className="max-w-full truncate">
                  {row.jns_trp ?? '-'}
                </Badge>
              </div>
              <p className="text-xs text-ink-secondary line-clamp-2">
                {row.cat_prog ?? '-'}
              </p>
              <p className="text-[11px] text-ink-muted truncate">
                {row.nm_trps ?? '-'}
              </p>
            </div>
          )}
        />
      )}

      {activeTab === 'resep' &&
        (!canReadResep ? (
          <div className="bg-white border border-amber-200 rounded-[20px] p-5 flex items-start gap-3 text-sm text-[#B45309] dark:text-amber-200 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Akses Terbatas</p>
              <p className="mt-1 text-xs leading-relaxed">
                Log resep hanya dapat diakses oleh Dokter dan Administrator.
              </p>
            </div>
          </div>
        ) : (
          <ResponsiveDataView
            data={prescriptionRows}
            columns={resepColumns}
            getRowKey={(row) => row.id_rsp}
            emptyState={
              <EmptyState
                title="Belum ada data resep"
                description="Ubah rentang tanggal untuk melihat log obat."
              />
            }
            renderMobileCard={(row) => (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-clinical min-w-0 truncate">
                    {row.nm_obt}
                  </p>
                  <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                    {formatTanggalWaktu(row.tgl)}
                  </span>
                </div>
                <p className="text-xs font-medium text-ink truncate">
                  {row.pasien} • {row.dokter}
                </p>
                <p className="text-xs text-ink-secondary">
                  {row.dss} — {row.ket}
                </p>
              </div>
            )}
          />
        ))}
    </div>
  );
}
