'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  UserPlus,
  Pencil,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  Database,
  RefreshCw,
} from 'lucide-react';
import {
  createStaffAction,
  updateStaffAction,
  deleteStaffAction,
} from '@/actions/admin';
import { formatTanggal, formatTanggalWaktu } from '@/lib/format';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast, type ToastMessage } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ResponsiveDataView, type DataColumn } from '@/components/clinical/ResponsiveDataView';
import {
  ROLE_LABELS,
  type Dokter,
  type UserRole,
} from '@/types/clinical';

export interface StaffRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  id_dr: number | null;
  doctorName: string | null;
  created_at: string;
}

export interface LoginLogRow {
  id: number;
  email: string;
  status: string;
  reason: string | null;
  ip_address: string | null;
  location: string | null;
  user_agent: string | null;
  created_at: string;
}

const ROLE_BADGE_TONE: Record<UserRole, BadgeTone> = {
  admin: 'info',
  dokter: 'success',
  terapis: 'warning',
};

export function AdminStaffClient({
  currentUserId,
  staff,
  doctors,
  loginLogs,
  serviceKeyMissing,
}: {
  currentUserId: string;
  staff: StaffRow[];
  doctors: Dokter[];
  loginLogs: LoginLogRow[];
  serviceKeyMissing: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'failed'>('all');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('dokter');
  const [idDr, setIdDr] = useState<string>('');

  const openCreateModal = () => {
    setEmail('');
    setPassword('');
    setFullName('');
    setRole('dokter');
    setIdDr('');
    setCreateOpen(true);
  };

  const openEditModal = (row: StaffRow) => {
    setEditing(row);
    setFullName(row.full_name);
    setRole(row.role);
    setIdDr(row.id_dr ? String(row.id_dr) : '');
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const res = await createStaffAction({
        email,
        password,
        full_name: fullName,
        role,
        id_dr: role === 'dokter' && idDr ? Number(idDr) : null,
      });
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setCreateOpen(false);
      setToast({ type: 'success', text: 'Akun staf baru dibuat.' });
    });
  };

  const handleUpdate = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await updateStaffAction({
        id: editing.id,
        full_name: fullName,
        role,
        id_dr: role === 'dokter' && idDr ? Number(idDr) : null,
      });
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setEditing(null);
      setToast({ type: 'success', text: 'Peran akun diperbarui.' });
    });
  };

  const handleDelete = (row: StaffRow) => {
    if (row.id === currentUserId) {
      setToast({
        type: 'error',
        text: 'Anda tidak dapat menghapus akun Anda sendiri.',
      });
      return;
    }
    if (!window.confirm(`Hapus akun "${row.full_name}"?`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteStaffAction(row.id);
      if (!res.ok) {
        setToast({ type: 'error', text: res.error });
        return;
      }
      setToast({ type: 'success', text: `Akun ${row.full_name} dihapus.` });
    });
  };

  const columns: DataColumn<StaffRow>[] = [
    {
      key: 'full_name',
      header: 'Nama & Email',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar name={row.full_name} avatarUrl={row.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-ink truncate">{row.full_name}</p>
            <p className="text-xs text-ink-muted truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Peran',
      render: (row) => (
        <Badge tone={ROLE_BADGE_TONE[row.role]}>{ROLE_LABELS[row.role]}</Badge>
      ),
    },
    {
      key: 'link',
      header: 'Tautan Dokter',
      render: (row) => {
        if (row.role === 'dokter') {
          return (
            <span className="text-sm text-ink-secondary">
              {row.doctorName ?? 'Belum ditautkan'}
            </span>
          );
        }
        return <span className="text-xs text-ink-muted">-</span>;
      },
    },
    {
      key: 'created_at',
      header: 'Dibuat',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary">{formatTanggal(row.created_at)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(row)}
            disabled={isPending || serviceKeyMissing}
          >
            <Pencil className="w-3.5 h-3.5" />
            Ubah
          </GlassButton>
          <GlassButton
            variant="danger"
            size="sm"
            onClick={() => handleDelete(row)}
            disabled={isPending || serviceKeyMissing || row.id === currentUserId}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </GlassButton>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">
          Kelola Akun
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/dashboard/admin/database"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-full text-xs font-semibold bg-glass hover:bg-surface active:scale-[0.97] text-ink backdrop-blur-xl border border-hairline shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition-all duration-150"
          >
            <Database className="w-3.5 h-3.5 text-clinical" />
            Database
          </Link>
          <GlassButton
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            disabled={serviceKeyMissing}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Akun
          </GlassButton>
        </div>
      </div>

      {serviceKeyMissing && (
        <div className="rounded-[20px] border border-amber-300 bg-[#FEF3C7] dark:bg-amber-950/60 dark:border-amber-800/50 p-4 flex items-start gap-3 text-sm text-[#B45309] dark:text-amber-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Pembuatan akun staf baru belum aktif
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Hubungi administrator sistem untuk mengaktifkan pengelolaan akun lengkap.
            </p>
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ResponsiveDataView
        data={staff}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyState={
          <EmptyState
            icon={<ShieldCheck className="w-5 h-5" />}
            title="Belum ada akun staf"
            description="Tambahkan akun staf internal untuk memulai."
          />
        }
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserAvatar name={row.full_name} avatarUrl={row.avatar_url} size="sm" />
                <p className="text-sm font-semibold text-ink min-w-0 truncate">
                  {row.full_name}
                </p>
              </div>
              <Badge tone={ROLE_BADGE_TONE[row.role]} className="shrink-0">
                {ROLE_LABELS[row.role]}
              </Badge>
            </div>
            <p className="text-xs text-ink-muted truncate">
              {row.email}
              {row.role === 'dokter' && row.doctorName ? ` • ${row.doctorName}` : ''}
            </p>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="text-[11px] text-ink-muted tabular-nums">
                {formatTanggal(row.created_at)}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <GlassButton
                  variant="secondary"
                  size="sm"
                  onClick={() => openEditModal(row)}
                  disabled={isPending || serviceKeyMissing}
                  className="min-h-[32px] px-2.5"
                >
                  Ubah
                </GlassButton>
                <GlassButton
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(row)}
                  disabled={isPending || serviceKeyMissing || row.id === currentUserId}
                  className="min-h-[32px] px-2.5"
                >
                  Hapus
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="dr. Hendra Wijaya / Ahmad Fauzan"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@klinik.id"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Kata Sandi Awal *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Peran *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            >
              <option value="dokter">Dokter</option>
              <option value="terapis">Terapis</option>
              <option value="admin">Staf Administrasi Medis</option>
            </select>
          </div>

          {role === 'dokter' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tautkan Dokter (Opsional)
              </label>
              <select
                value={idDr}
                onChange={(e) => setIdDr(e.target.value)}
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              >
                <option value="">-- Pilih Dokter --</option>
                {doctors.map((doc) => (
                  <option key={doc.id_dr} value={doc.id_dr}>
                    {doc.nama} ({doc.no_str})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              onClick={() => setCreateOpen(false)}
              disabled={isPending}
            >
              Batal
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={isPending}>
              {isPending ? 'Menyimpan...' : 'Simpan'}
            </GlassButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Ubah Akun"
      >
        <form onSubmit={handleUpdate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Peran *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
            >
              <option value="dokter">Dokter</option>
              <option value="terapis">Terapis</option>
              <option value="admin">Staf Administrasi Medis</option>
            </select>
          </div>

          {role === 'dokter' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tautkan Dokter
              </label>
              <select
                value={idDr}
                onChange={(e) => setIdDr(e.target.value)}
                className="w-full h-11 px-3.5 text-[15px] text-ink bg-recessed hover:opacity-90 focus:bg-surface rounded-xl border border-transparent focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 focus:outline-none transition-colors duration-150"
              >
                <option value="">-- Tidak Ditautkan --</option>
                {doctors.map((doc) => (
                  <option key={doc.id_dr} value={doc.id_dr}>
                    {doc.nama} ({doc.no_str})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              onClick={() => setEditing(null)}
              disabled={isPending}
            >
              Batal
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={isPending}>
              {isPending ? 'Menyimpan...' : 'Simpan'}
            </GlassButton>
          </div>
        </form>
      </Modal>

      {/* Log Aktivitas Masuk (Hanya Admin, Tercatat Saat Klik Tombol Masuk) */}
      <section className="pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Log Aktivitas Masuk
            </h2>
            <p className="text-xs text-ink-muted">
              Mencatat percobaan masuk (berhasil maupun gagal) saat tombol Masuk diklik. Hanya dapat dilihat oleh Admin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => startTransition(() => router.refresh())}
              disabled={isPending}
              title="Muat ulang log aktivitas"
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-recessed hover:bg-surface border border-hairline text-xs font-semibold text-ink-secondary hover:text-ink transition-colors duration-150 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isPending ? 'Memuat...' : 'Refresh'}</span>
            </button>

            <div className="inline-flex p-1 rounded-xl bg-recessed border border-hairline gap-1">
            {(
              [
                ['all', 'Semua'],
                ['success', 'Berhasil'],
                ['failed', 'Gagal'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLogFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  logFilter === key
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
            </div>
          </div>
        </div>

        <div className="bg-surface border border-hairline rounded-[20px] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          {loginLogs.filter((l) => logFilter === 'all' || l.status === logFilter).length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              Belum ada catatan aktivitas masuk pada filter ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-recessed/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Waktu</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3">IP &amp; Lokasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                  {loginLogs
                    .filter((l) => logFilter === 'all' || l.status === logFilter)
                    .map((log) => (
                      <tr key={log.id} className="hover:bg-recessed/50 transition-colors duration-150">
                        <td className="px-4 py-3 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                          {formatTanggalWaktu(log.created_at)}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-ink">
                          {log.email}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={log.status === 'success' ? 'success' : 'danger'}>
                            {log.status === 'success' ? 'Berhasil' : 'Gagal'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-secondary max-w-xs">
                          {log.reason ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                          {log.ip_address ?? '-'}
                          {log.location ? ` · ${log.location}` : ''}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
