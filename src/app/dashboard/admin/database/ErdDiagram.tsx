'use client';

import { useState } from 'react';
import { ArrowRight, KeyRound, Link2 } from 'lucide-react';
import type { DbTableName } from '@/lib/validators/database';

interface ColumnDef {
  name: string;
  type: string;
  key?: 'PK' | 'FK' | 'UQ';
}

interface TableSchemaMeta {
  name: DbTableName;
  label: string;
  description: string;
  columns: ColumnDef[];
  relationsSummary: string;
  relatedTables: DbTableName[];
  pos: { x: number; y: number; w: number; h: number };
}

const TABLE_SCHEMAS: Record<DbTableName, TableSchemaMeta> = {
  dr: {
    name: 'dr',
    label: 'Master Dokter',
    description: 'Data dokter pemeriksa & nomor STR unik',
    columns: [
      { name: 'id_dr', type: 'INT', key: 'PK' },
      { name: 'nama', type: 'VARCHAR(100)' },
      { name: 'sps', type: 'VARCHAR(50)' },
      { name: 'no_str', type: 'VARCHAR(50)', key: 'UQ' },
      { name: 'no_telp', type: 'VARCHAR(20)' },
    ],
    relationsSummary:
      'dr (1) ── MEMERIKSA ── (N) pmrks (ON UPDATE CASCADE, ON DELETE RESTRICT) • ditautkan opsional oleh profiles.id_dr (ON DELETE SET NULL).',
    relatedTables: ['pmrks', 'profiles'],
    pos: { x: 416, y: 20, w: 268, h: 196 },
  },
  psn: {
    name: 'psn',
    label: 'Master Pasien',
    description: 'Identitas pasien rawat jalan & kontak wali',
    columns: [
      { name: 'id_psn', type: 'INT', key: 'PK' },
      { name: 'nma', type: 'VARCHAR(100)' },
      { name: 'tgl_lhr', type: 'DATE' },
      { name: 'jns_klmn', type: 'VARCHAR(10)' },
      { name: 'almt', type: 'TEXT' },
      { name: 'ktk_wli', type: 'VARCHAR(20)' },
      { name: 'tgl_msk', type: 'DATE' },
    ],
    relationsSummary:
      'psn (1) ── MENJALANI ── (N) pmrks & psn (1) ── MENGIKUTI ── (N) s_trp (ON UPDATE CASCADE ON DELETE RESTRICT).',
    relatedTables: ['pmrks', 's_trp'],
    pos: { x: 840, y: 20, w: 280, h: 240 },
  },
  profiles: {
    name: 'profiles',
    label: 'Akun Staf & RBAC',
    description: 'Ekstensi auth.users khusus 3 staf internal',
    columns: [
      { name: 'id', type: 'UUID', key: 'PK' },
      { name: 'full_name', type: 'VARCHAR(100)' },
      { name: 'role', type: 'VARCHAR(20)' },
      { name: 'id_dr', type: 'INT', key: 'FK' },
      { name: 'avatar_url', type: 'TEXT' },
      { name: 'created_at', type: 'TIMESTAMPTZ' },
    ],
    relationsSummary:
      'profiles.id → auth.users(id) (ON DELETE CASCADE) • Tautan opsional profiles.id_dr → dr(id_dr) (ON UPDATE CASCADE ON DELETE SET NULL).',
    relatedTables: ['dr'],
    pos: { x: 20, y: 20, w: 268, h: 220 },
  },
  pmrks: {
    name: 'pmrks',
    label: 'Pemeriksaan Klinis',
    description: 'Rekam diagnosis & catatan kunjungan medis',
    columns: [
      { name: 'id_pmrks', type: 'INT', key: 'PK' },
      { name: 'id_psn', type: 'INT', key: 'FK' },
      { name: 'id_dr', type: 'INT', key: 'FK' },
      { name: 'tgl', type: 'TIMESTAMPTZ' },
      { name: 'dgns', type: 'TEXT' },
      { name: 'cttn', type: 'TEXT' },
    ],
    relationsSummary:
      'Anak dari dr & psn (ON DELETE RESTRICT) • Induk dari rsp: pmrks (1) ── DIBERIKAN ── (N) rsp.',
    relatedTables: ['dr', 'psn', 'rsp'],
    pos: { x: 416, y: 332, w: 280, h: 218 },
  },
  s_trp: {
    name: 's_trp',
    label: 'Sesi & Tindakan Terapi',
    description: 'Catatan terapi & progress note perkembangan',
    columns: [
      { name: 'id_trp', type: 'INT', key: 'PK' },
      { name: 'id_psn', type: 'INT', key: 'FK' },
      { name: 'tgl', type: 'TIMESTAMPTZ' },
      { name: 'jns_trp', type: 'VARCHAR(50)' },
      { name: 'nm_trps', type: 'VARCHAR(100)' },
      { name: 'cat_prog', type: 'TEXT' },
    ],
    relationsSummary:
      'psn (1) ── MENGIKUTI ── (N) s_trp (ON UPDATE CASCADE, ON DELETE RESTRICT).',
    relatedTables: ['psn'],
    pos: { x: 840, y: 332, w: 280, h: 218 },
  },
  rsp: {
    name: 'rsp',
    label: 'Resep Obat Pasien',
    description: 'Item obat, dosis, dan aturan pakai per pemeriksaan',
    columns: [
      { name: 'id_rsp', type: 'INT', key: 'PK' },
      { name: 'id_pmrks', type: 'INT', key: 'FK' },
      { name: 'nm_obt', type: 'VARCHAR(100)' },
      { name: 'dss', type: 'VARCHAR(50)' },
      { name: 'ket', type: 'VARCHAR(100)' },
    ],
    relationsSummary:
      'pmrks (1) ── DIBERIKAN ── (N) rsp (ON UPDATE CASCADE, ON DELETE RESTRICT).',
    relatedTables: ['pmrks'],
    pos: { x: 20, y: 344, w: 268, h: 196 },
  },
};

interface RelationEdge {
  id: string;
  from: DbTableName;
  to: DbTableName;
  label: string;
  cardinalityFrom: string;
  cardinalityTo: string;
  path: string;
  labelPos: { x: number; y: number };
}

const RELATION_EDGES: RelationEdge[] = [
  {
    id: 'profiles-dr',
    from: 'profiles',
    to: 'dr',
    label: 'TAUTAN',
    cardinalityFrom: 'N',
    cardinalityTo: '1',
    path: 'M 288 120 L 416 120',
    labelPos: { x: 352, y: 120 },
  },
  {
    id: 'dr-pmrks',
    from: 'dr',
    to: 'pmrks',
    label: 'MEMERIKSA',
    cardinalityFrom: '1',
    cardinalityTo: 'N',
    path: 'M 520 216 L 520 332',
    labelPos: { x: 520, y: 274 },
  },
  {
    id: 'psn-pmrks',
    from: 'psn',
    to: 'pmrks',
    label: 'MENJALANI',
    cardinalityFrom: '1',
    cardinalityTo: 'N',
    path: 'M 880 260 L 880 286 L 636 286 L 636 332',
    labelPos: { x: 758, y: 286 },
  },
  {
    id: 'psn-strp',
    from: 'psn',
    to: 's_trp',
    label: 'MENGIKUTI',
    cardinalityFrom: '1',
    cardinalityTo: 'N',
    path: 'M 980 260 L 980 332',
    labelPos: { x: 980, y: 296 },
  },
  {
    id: 'pmrks-rsp',
    from: 'pmrks',
    to: 'rsp',
    label: 'DIBERIKAN',
    cardinalityFrom: '1',
    cardinalityTo: 'N',
    path: 'M 416 442 L 288 442',
    labelPos: { x: 352, y: 442 },
  },
];

const ORDERED_TABLES: DbTableName[] = [
  'dr',
  'psn',
  'profiles',
  'pmrks',
  's_trp',
  'rsp',
];

function renderKeyBadge(key: ColumnDef['key']) {
  if (!key) return null;
  if (key === 'PK') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/70 dark:text-amber-300">
        PK
      </span>
    );
  }
  if (key === 'FK') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-[#0048AC] dark:bg-blue-950/70 dark:text-slate-200">
        FK
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-recessed text-ink-secondary">
      UQ
    </span>
  );
}

export function ErdDiagram({
  counts,
  onOpenTable,
}: {
  counts: Record<DbTableName, number>;
  onOpenTable: (table: DbTableName) => void;
}) {
  const [selectedTable, setSelectedTable] = useState<DbTableName>('pmrks');

  const selectedMeta = TABLE_SCHEMAS[selectedTable];
  const isNodeHighlighted = (table: DbTableName) =>
    table === selectedTable || selectedMeta.relatedTables.includes(table);

  return (
    <div className="space-y-4">
      {/* Desktop / Horizontal Scroll Interactive SVG + Card Stage */}
      <div className="hidden md:block bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-x-auto">
        <div className="relative w-[1140px] h-[588px] mx-auto select-none">
          {/* Orthogonal SVG Connector Layer */}
          <svg
            width="1140"
            height="588"
            viewBox="0 0 1140 588"
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            {RELATION_EDGES.map((edge) => {
              const active =
                edge.from === selectedTable || edge.to === selectedTable;
              return (
                <g key={edge.id} opacity={active ? 1 : 0.35}>
                  <path
                    d={edge.path}
                    fill="none"
                    stroke={active ? '#0048AC' : '#64748B'}
                    strokeWidth={active ? 2.25 : 1.5}
                    strokeDasharray={edge.label === 'TAUTAN' ? '5 4' : undefined}
                  />
                  <rect
                    x={edge.labelPos.x - 49}
                    y={edge.labelPos.y - 10}
                    width="98"
                    height="20"
                    rx="10"
                    fill={active ? '#0048AC' : '#1E293B'}
                    stroke={active ? '#0048AC' : '#475569'}
                    strokeWidth="1"
                  />
                  <text
                    x={edge.labelPos.x}
                    y={edge.labelPos.y + 3.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {edge.cardinalityFrom} : {edge.cardinalityTo} {edge.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Table Node Cards */}
          {ORDERED_TABLES.map((tableKey) => {
            const meta = TABLE_SCHEMAS[tableKey];
            const isSelected = tableKey === selectedTable;
            const highlighted = isNodeHighlighted(tableKey);

            return (
              <button
                key={tableKey}
                type="button"
                onClick={() => setSelectedTable(tableKey)}
                style={{
                  left: `${meta.pos.x}px`,
                  top: `${meta.pos.y}px`,
                  width: `${meta.pos.w}px`,
                }}
                className={`absolute text-left bg-surface rounded-[18px] border transition-all duration-150 cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'border-[#0048AC] ring-1 ring-[#0048AC]/25 shadow-md z-20'
                    : highlighted
                    ? 'border-slate-300 dark:border-zinc-600 shadow-[0_4px_14px_rgba(15,23,42,0.06)] z-10'
                    : 'border-hairline opacity-40 shadow-xs'
                }`}
              >
                <div
                  className={`px-3.5 py-2.5 border-b border-hairline flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/50'
                      : 'bg-recessed/70'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink font-mono">
                      public.{meta.name}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {meta.label}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface border border-hairline text-ink tabular-nums shrink-0">
                    {counts[tableKey]}
                  </span>
                </div>

                <div className="px-3.5 py-2 divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                  {meta.columns.map((col) => (
                    <div
                      key={col.name}
                      className="py-1 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 font-mono text-ink min-w-0 truncate">
                        {renderKeyBadge(col.key)}
                        <span className="truncate">{col.name}</span>
                      </span>
                      <span className="text-[10px] font-medium text-ink-muted shrink-0">
                        {col.type}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Interactive Schema Cards */}
      <div className="grid grid-cols-1 gap-2.5 md:hidden">
        {ORDERED_TABLES.map((tableKey) => {
          const meta = TABLE_SCHEMAS[tableKey];
          const isSelected = tableKey === selectedTable;
          const highlighted = isNodeHighlighted(tableKey);

          return (
            <button
              key={tableKey}
              type="button"
              onClick={() => setSelectedTable(tableKey)}
              className={`w-full text-left bg-surface rounded-[20px] border p-3.5 transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'border-[#0048AC] ring-1 ring-[#0048AC]/25'
                  : highlighted
                  ? 'border-hairline'
                  : 'border-hairline opacity-55'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-hairline">
                <div>
                  <p className="text-sm font-bold text-ink font-mono">
                    {meta.name}{' '}
                    <span className="font-sans font-medium text-ink-muted text-xs">
                      · {meta.label}
                    </span>
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-recessed text-ink tabular-nums shrink-0">
                  {counts[tableKey]} baris
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {meta.columns.map((col) => (
                  <span
                    key={col.name}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-recessed text-[11px] font-mono text-ink"
                  >
                    {renderKeyBadge(col.key)}
                    {col.name}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Selected Table Summary Strip */}
      <section className="bg-surface border border-hairline rounded-[20px] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-clinical shrink-0" />
            <p className="text-sm font-bold text-ink font-mono">
              public.{selectedMeta.name}{' '}
              <span className="font-sans font-medium text-ink-muted">
                ({selectedMeta.label} · {counts[selectedTable]} baris)
              </span>
            </p>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed flex items-start gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
            <span>{selectedMeta.relationsSummary}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenTable(selectedTable)}
          className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-[#0048AC] dark:hover:bg-[#003B8E] active:scale-[0.97] text-white backdrop-blur-xl border border-white/15 shadow-sm transition-all duration-150 cursor-pointer"
        >
          Buka Data Tabel
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
}
