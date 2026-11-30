'use client';

import type { ReactNode } from 'react';
import { Database, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassButton } from '@/components/ui/GlassButton';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { formatTanggal, formatTanggalWaktu } from '@/lib/format';
import type { DbTableName } from '@/lib/validators/database';
import type {
  Dokter,
  Pasien,
  Pemeriksaan,
  Profile,
  Resep,
  Terapi,
} from '@/types/clinical';
import type { DatabaseDataset, TableResolvers } from './tableConfig';

type AnyRow = Dokter | Pasien | Pemeriksaan | Terapi | Resep | Profile;

export function DatabaseTableView({
  activeTable,
  dataset,
  resolvers,
  searchQuery,
  isPending,
  onEdit,
  onDelete,
}: {
  activeTable: DbTableName;
  dataset: DatabaseDataset;
  resolvers: TableResolvers;
  searchQuery: string;
  isPending: boolean;
  onEdit: (id: string | number, row: AnyRow) => void;
  onDelete: (id: string | number, label: string) => void;
}) {
  const q = searchQuery.trim().toLowerCase();
  const matches = (tokens: Array<string | number | null | undefined>) =>
    !q || tokens.some((t) => String(t ?? '').toLowerCase().includes(q));

  if (activeTable === 'psn') {
    const rows = dataset.psn.filter((r) =>
      matches([r.id_psn, r.nma, r.almt, r.ktk_wli, r.jns_klmn])
    );
    return (
      <TableRenderWrapper
        isEmpty={rows.length === 0}
        headers={['id_psn', 'nma', 'jns_klmn / tgl_lhr', 'ktk_wli', 'tgl_msk', 'Aksi']}
        desktopRows={rows.map((r) => (
          <tr key={r.id_psn} className="hover:bg-recessed/50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-clinical tabular-nums">
              #{r.id_psn}
            </td>
            <td className="px-4 py-3">
              <p className="font-semibold text-ink">{r.nma}</p>
              <p className="text-xs text-ink-muted">{r.almt ?? '-'}</p>
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
              {r.jns_klmn ?? '-'} • {formatTanggal(r.tgl_lhr)}
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
              {r.ktk_wli ?? '-'}
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
              {formatTanggal(r.tgl_msk)}
            </td>
            <td className="px-4 py-3 text-right">
              <RowActionButtons
                disabled={isPending}
                onEdit={() => onEdit(r.id_psn, r)}
                onDelete={() => onDelete(r.id_psn, `#${r.id_psn} (${r.nma})`)}
              />
            </td>
          </tr>
        ))}
        mobileCards={rows.map((r) => (
          <MobileDbCard
            key={r.id_psn}
            title={r.nma}
            pkLabel={`#${r.id_psn}`}
            fields={[
              { k: 'Gender', v: r.jns_klmn ?? '-' },
              { k: 'Wali', v: r.ktk_wli ?? '-' },
              { k: 'Masuk', v: formatTanggal(r.tgl_msk) },
            ]}
            disabled={isPending}
            onEdit={() => onEdit(r.id_psn, r)}
            onDelete={() => onDelete(r.id_psn, `#${r.id_psn} (${r.nma})`)}
          />
        ))}
      />
    );
  }

  if (activeTable === 'dr') {
    const rows = dataset.dr.filter((r) =>
      matches([r.id_dr, r.nama, r.sps, r.no_str, r.no_telp])
    );
    return (
      <TableRenderWrapper
        isEmpty={rows.length === 0}
        headers={['id_dr', 'nama', 'sps', 'no_str', 'no_telp', 'Aksi']}
        desktopRows={rows.map((r) => (
          <tr key={r.id_dr} className="hover:bg-recessed/50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-clinical tabular-nums">
              #{r.id_dr}
            </td>
            <td className="px-4 py-3 font-semibold text-ink">{r.nama}</td>
            <td className="px-4 py-3">
              <Badge tone="info">{r.sps ?? '-'}</Badge>
            </td>
            <td className="px-4 py-3 text-xs font-mono text-ink-secondary">
              {r.no_str}
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums">
              {r.no_telp ?? '-'}
            </td>
            <td className="px-4 py-3 text-right">
              <RowActionButtons
                disabled={isPending}
                onEdit={() => onEdit(r.id_dr, r)}
                onDelete={() => onDelete(r.id_dr, `#${r.id_dr} (${r.nama})`)}
              />
            </td>
          </tr>
        ))}
        mobileCards={rows.map((r) => (
          <MobileDbCard
            key={r.id_dr}
            title={r.nama}
            pkLabel={`#${r.id_dr}`}
            fields={[
              { k: 'Spesialisasi', v: r.sps ?? '-' },
              { k: 'STR', v: r.no_str },
              { k: 'Telp', v: r.no_telp ?? '-' },
            ]}
            disabled={isPending}
            onEdit={() => onEdit(r.id_dr, r)}
            onDelete={() => onDelete(r.id_dr, `#${r.id_dr} (${r.nama})`)}
          />
        ))}
      />
    );
  }

  if (activeTable === 'pmrks') {
    const rows = dataset.pmrks.filter((r) =>
      matches([
        r.id_pmrks,
        resolvers.patientLabel(r.id_psn),
        resolvers.doctorLabel(r.id_dr),
        r.dgns,
        r.cttn,
      ])
    );
    return (
      <TableRenderWrapper
        isEmpty={rows.length === 0}
        headers={['id_pmrks', 'id_psn (FK)', 'id_dr (FK)', 'tgl', 'dgns', 'Aksi']}
        desktopRows={rows.map((r) => (
          <tr key={r.id_pmrks} className="hover:bg-recessed/50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-clinical tabular-nums">
              #{r.id_pmrks}
            </td>
            <td className="px-4 py-3">
              <Badge tone="info">{resolvers.patientLabel(r.id_psn)}</Badge>
            </td>
            <td className="px-4 py-3">
              <Badge tone="neutral">{resolvers.doctorLabel(r.id_dr)}</Badge>
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
              {formatTanggalWaktu(r.tgl)}
            </td>
            <td className="px-4 py-3 text-xs text-ink max-w-xs">
              <p className="font-semibold line-clamp-1">{r.dgns}</p>
              {r.cttn && <p className="text-ink-muted line-clamp-1">{r.cttn}</p>}
            </td>
            <td className="px-4 py-3 text-right">
              <RowActionButtons
                disabled={isPending}
                onEdit={() => onEdit(r.id_pmrks, r)}
                onDelete={() => onDelete(r.id_pmrks, `#${r.id_pmrks}`)}
              />
            </td>
          </tr>
        ))}
        mobileCards={rows.map((r) => (
          <MobileDbCard
            key={r.id_pmrks}
            title={resolvers.patientLabel(r.id_psn)}
            pkLabel={`#${r.id_pmrks}`}
            fields={[
              { k: 'Dokter', v: resolvers.doctorLabel(r.id_dr) },
              { k: 'Waktu', v: formatTanggalWaktu(r.tgl) },
              { k: 'Diagnosis', v: r.dgns },
            ]}
            disabled={isPending}
            onEdit={() => onEdit(r.id_pmrks, r)}
            onDelete={() => onDelete(r.id_pmrks, `#${r.id_pmrks}`)}
          />
        ))}
      />
    );
  }

  if (activeTable === 's_trp') {
    const rows = dataset.s_trp.filter((r) =>
      matches([r.id_trp, resolvers.patientLabel(r.id_psn), r.jns_trp, r.nm_trps, r.cat_prog])
    );
    return (
      <TableRenderWrapper
        isEmpty={rows.length === 0}
        headers={['id_trp', 'id_psn (FK)', 'tgl', 'jns_trp', 'cat_prog', 'Aksi']}
        desktopRows={rows.map((r) => (
          <tr key={r.id_trp} className="hover:bg-recessed/50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-clinical tabular-nums">
              #{r.id_trp}
            </td>
            <td className="px-4 py-3">
              <Badge tone="info">{resolvers.patientLabel(r.id_psn)}</Badge>
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
              {formatTanggalWaktu(r.tgl)}
            </td>
            <td className="px-4 py-3">
              <Badge tone="warning" className="max-w-[180px] truncate">
                {r.jns_trp ?? '-'}
              </Badge>
              <p className="text-[11px] text-ink-muted mt-0.5">{r.nm_trps ?? '-'}</p>
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary max-w-xs line-clamp-2">
              {r.cat_prog ?? '-'}
            </td>
            <td className="px-4 py-3 text-right">
              <RowActionButtons
                disabled={isPending}
                onEdit={() => onEdit(r.id_trp, r)}
                onDelete={() => onDelete(r.id_trp, `#${r.id_trp}`)}
              />
            </td>
          </tr>
        ))}
        mobileCards={rows.map((r) => (
          <MobileDbCard
            key={r.id_trp}
            title={resolvers.patientLabel(r.id_psn)}
            pkLabel={`#${r.id_trp}`}
            fields={[
              { k: 'Jenis', v: r.jns_trp ?? '-' },
              { k: 'Terapis', v: r.nm_trps ?? '-' },
              { k: 'Catatan', v: r.cat_prog ?? '-' },
            ]}
            disabled={isPending}
            onEdit={() => onEdit(r.id_trp, r)}
            onDelete={() => onDelete(r.id_trp, `#${r.id_trp}`)}
          />
        ))}
      />
    );
  }

  if (activeTable === 'rsp') {
    const rows = dataset.rsp.filter((r) =>
      matches([r.id_rsp, resolvers.examLabel(r.id_pmrks), r.nm_obt, r.dss, r.ket])
    );
    return (
      <TableRenderWrapper
        isEmpty={rows.length === 0}
        headers={['id_rsp', 'id_pmrks (FK)', 'nm_obt', 'dss', 'ket', 'Aksi']}
        desktopRows={rows.map((r) => (
          <tr key={r.id_rsp} className="hover:bg-recessed/50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-clinical tabular-nums">
              #{r.id_rsp}
            </td>
            <td className="px-4 py-3">
              <Badge tone="info">{resolvers.examLabel(r.id_pmrks)}</Badge>
            </td>
            <td className="px-4 py-3 font-semibold text-ink text-xs sm:text-sm">
              {r.nm_obt}
            </td>
            <td className="px-4 py-3 text-xs text-ink-secondary">{r.dss ?? '-'}</td>
            <td className="px-4 py-3 text-xs text-ink-muted">{r.ket ?? '-'}</td>
            <td className="px-4 py-3 text-right">
              <RowActionButtons
                disabled={isPending}
                onEdit={() => onEdit(r.id_rsp, r)}
                onDelete={() => onDelete(r.id_rsp, `#${r.id_rsp} (${r.nm_obt})`)}
              />
            </td>
          </tr>
        ))}
        mobileCards={rows.map((r) => (
          <MobileDbCard
            key={r.id_rsp}
            title={r.nm_obt}
            pkLabel={`#${r.id_rsp}`}
            fields={[
              { k: 'Periksa', v: resolvers.examLabel(r.id_pmrks) },
              { k: 'Dosis', v: r.dss ?? '-' },
              { k: 'Ket', v: r.ket ?? '-' },
            ]}
            disabled={isPending}
            onEdit={() => onEdit(r.id_rsp, r)}
            onDelete={() => onDelete(r.id_rsp, `#${r.id_rsp} (${r.nm_obt})`)}
          />
        ))}
      />
    );
  }

  const profileRows = dataset.profiles.filter((r) =>
    matches([r.id, r.full_name, r.role, r.id_dr])
  );
  return (
    <TableRenderWrapper
      isEmpty={profileRows.length === 0}
      headers={['Akun Staf', 'role', 'id_dr (FK)', 'Aksi']}
      desktopRows={profileRows.map((r) => (
        <tr key={r.id} className="hover:bg-recessed/50">
          <td className="px-4 py-3">
            <div className="flex items-center gap-2.5">
              <UserAvatar name={r.full_name} avatarUrl={r.avatar_url} size="sm" />
              <div className="min-w-0">
                <p className="font-semibold text-ink truncate">{r.full_name}</p>
                <p className="font-mono text-[11px] text-ink-muted">{r.id.slice(0, 8)}…</p>
              </div>
            </div>
          </td>
          <td className="px-4 py-3">
            <Badge tone="info">{r.role}</Badge>
          </td>
          <td className="px-4 py-3 text-xs text-ink-secondary">
            {r.id_dr ? resolvers.doctorLabel(r.id_dr) : '-'}
          </td>
          <td className="px-4 py-3 text-right">
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => onEdit(r.id, r)}
              disabled={isPending}
            >
              <Pencil className="w-3.5 h-3.5" />
              Ubah
            </GlassButton>
          </td>
        </tr>
      ))}
      mobileCards={profileRows.map((r) => (
        <div
          key={r.id}
          className="bg-surface border border-hairline rounded-[20px] p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserAvatar name={r.full_name} avatarUrl={r.avatar_url} size="sm" />
              <p className="text-sm font-semibold text-ink truncate">{r.full_name}</p>
            </div>
            <Badge tone="info" className="shrink-0">
              {r.role}
            </Badge>
          </div>
          <p className="text-xs text-ink-muted truncate">
            {r.id_dr ? `Dokter: ${resolvers.doctorLabel(r.id_dr)}` : `UUID: ${r.id.slice(0, 8)}…`}
          </p>
          <div className="flex justify-end pt-2 border-t border-hairline">
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => onEdit(r.id, r)}
              disabled={isPending}
              className="min-h-[32px] px-3"
            >
              Ubah
            </GlassButton>
          </div>
        </div>
      ))}
    />
  );
}

function TableRenderWrapper({
  isEmpty,
  headers,
  desktopRows,
  mobileCards,
}: {
  isEmpty: boolean;
  headers: string[];
  desktopRows: ReactNode;
  mobileCards: ReactNode;
}) {
  if (isEmpty) {
    return (
      <EmptyState
        icon={<Database className="w-5 h-5" />}
        title="Tidak ada data"
        description="Belum ada baris atau tidak ada yang cocok dengan filter."
      />
    );
  }

  return (
    <>
      <div className="space-y-2.5 md:hidden">{mobileCards}</div>
      <div className="hidden md:block bg-surface border border-hairline rounded-[20px] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-recessed/70">
                {headers.map((h) => (
                  <th
                    key={h}
                    className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted ${
                      h === 'Aksi' ? 'text-right' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
              {desktopRows}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function RowActionButtons({
  disabled,
  onEdit,
  onDelete,
}: {
  disabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      <GlassButton variant="secondary" size="sm" onClick={onEdit} disabled={disabled}>
        <Pencil className="w-3.5 h-3.5" />
        Ubah
      </GlassButton>
      <GlassButton variant="danger" size="sm" onClick={onDelete} disabled={disabled}>
        <Trash2 className="w-3.5 h-3.5" />
        Hapus
      </GlassButton>
    </div>
  );
}

function MobileDbCard({
  title,
  pkLabel,
  fields,
  disabled,
  onEdit,
  onDelete,
}: {
  title: string;
  pkLabel: string;
  fields: Array<{ k: string; v: string }>;
  disabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-surface border border-hairline rounded-[20px] p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink min-w-0 truncate">{title}</p>
        <span className="text-[11px] font-mono font-semibold text-clinical tabular-nums shrink-0">
          {pkLabel}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1 text-xs">
        {fields.map((f) => (
          <div key={f.k} className="flex items-start justify-between gap-2">
            <span className="text-ink-muted shrink-0">{f.k}</span>
            <span className="text-ink-secondary text-right truncate">{f.v}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-1.5 pt-2 border-t border-hairline">
        <GlassButton
          variant="secondary"
          size="sm"
          onClick={onEdit}
          disabled={disabled}
          className="min-h-[32px] px-2.5"
        >
          Ubah
        </GlassButton>
        <GlassButton
          variant="danger"
          size="sm"
          onClick={onDelete}
          disabled={disabled}
          className="min-h-[32px] px-2.5"
        >
          Hapus
        </GlassButton>
      </div>
    </div>
  );
}
