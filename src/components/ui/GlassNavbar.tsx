'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Activity,
  FileBarChart2,
  UserCog,
  ShieldCheck,
  Database,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ThemeQuickToggle } from '@/components/ui/ThemeProvider';
import { logoutAction } from '@/actions/auth';
import { ROLE_LABELS, type CurrentUserContext, type UserRole } from '@/types/clinical';

interface NavItem {
  href: string;
  label: string;
  iconKey:
    | 'dashboard'
    | 'pasien'
    | 'pemeriksaan'
    | 'terapi'
    | 'dokter'
    | 'laporan'
    | 'pengaturan'
    | 'admin'
    | 'database';
  roles: UserRole[];
  group: 'Utama' | 'Pelayanan' | 'Master' | 'Sistem';
}

const SIDEBAR_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dasbor',
    iconKey: 'dashboard',
    roles: ['admin', 'dokter', 'terapis'],
    group: 'Utama',
  },
  {
    href: '/dashboard/pasien',
    label: 'Pasien',
    iconKey: 'pasien',
    roles: ['admin', 'dokter', 'terapis'],
    group: 'Pelayanan',
  },
  {
    href: '/dashboard/pemeriksaan',
    label: 'Pemeriksaan',
    iconKey: 'pemeriksaan',
    roles: ['admin', 'dokter'],
    group: 'Pelayanan',
  },
  {
    href: '/dashboard/terapi',
    label: 'Terapi',
    iconKey: 'terapi',
    roles: ['admin', 'terapis'],
    group: 'Pelayanan',
  },
  {
    href: '/dashboard/laporan',
    label: 'Laporan',
    iconKey: 'laporan',
    roles: ['admin', 'dokter'],
    group: 'Pelayanan',
  },
  {
    href: '/dashboard/dokter',
    label: 'Dokter',
    iconKey: 'dokter',
    roles: ['admin'],
    group: 'Master',
  },
  {
    href: '/dashboard/pengaturan',
    label: 'Akun',
    iconKey: 'pengaturan',
    roles: ['admin', 'dokter', 'terapis'],
    group: 'Sistem',
  },
  {
    href: '/dashboard/admin',
    label: 'Kelola Staf',
    iconKey: 'admin',
    roles: ['admin'],
    group: 'Sistem',
  },
  {
    href: '/dashboard/admin/database',
    label: 'Database & ERD',
    iconKey: 'database',
    roles: ['admin'],
    group: 'Sistem',
  },
];

const MOBILE_DOCK_ITEMS: Array<{
  href: string;
  label: string;
  iconKey: NavItem['iconKey'];
  roles: UserRole[];
}> = [
  { href: '/dashboard', label: 'Dasbor', iconKey: 'dashboard', roles: ['admin', 'dokter', 'terapis'] },
  { href: '/dashboard/pasien', label: 'Pasien', iconKey: 'pasien', roles: ['admin', 'dokter', 'terapis'] },
  { href: '/dashboard/dokter', label: 'Dokter', iconKey: 'dokter', roles: ['admin'] },
  { href: '/dashboard/pemeriksaan', label: 'Periksa', iconKey: 'pemeriksaan', roles: ['dokter'] },
  { href: '/dashboard/terapi', label: 'Terapi', iconKey: 'terapi', roles: ['terapis'] },
  { href: '/dashboard/laporan', label: 'Laporan', iconKey: 'laporan', roles: ['admin', 'dokter'] },
  { href: '/dashboard/pengaturan', label: 'Akun', iconKey: 'pengaturan', roles: ['admin', 'dokter', 'terapis'] },
];

function renderNavIcon(iconKey: NavItem['iconKey'], className: string) {
  switch (iconKey) {
    case 'dashboard':
      return <LayoutDashboard className={className} />;
    case 'pasien':
      return <Users className={className} />;
    case 'pemeriksaan':
      return <Stethoscope className={className} />;
    case 'terapi':
      return <Activity className={className} />;
    case 'dokter':
      return <UserCog className={className} />;
    case 'laporan':
      return <FileBarChart2 className={className} />;
    case 'pengaturan':
      return <Settings className={className} />;
    case 'admin':
      return <ShieldCheck className={className} />;
    case 'database':
      return <Database className={className} />;
  }
}

const ROLE_TONE: Record<UserRole, BadgeTone> = {
  admin: 'info',
  dokter: 'success',
  terapis: 'warning',
};

function isPathActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  if (href === '/dashboard/admin') {
    return pathname === '/dashboard/admin';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getSubpageBackTarget(pathname: string): { href: string; label: string } | null {
  if (/^\/dashboard\/pasien\/\d+/.test(pathname)) {
    return { href: '/dashboard/pasien', label: 'Pasien' };
  }
  if (pathname === '/dashboard/pemeriksaan/baru') {
    return { href: '/dashboard/pemeriksaan', label: 'Pemeriksaan' };
  }
  if (pathname === '/dashboard/admin/database') {
    return { href: '/dashboard/admin', label: 'Staf' };
  }
  return null;
}

const COLLAPSING_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/dashboard/admin/database', title: 'Database & ERD' },
  { prefix: '/dashboard/admin', title: 'Kelola Staf' },
  { prefix: '/dashboard/dokter', title: 'Dokter' },
  { prefix: '/dashboard/pasien/', title: 'Detail Pasien' },
  { prefix: '/dashboard/pasien', title: 'Pasien' },
  { prefix: '/dashboard/pemeriksaan/baru', title: 'Pemeriksaan Baru' },
  { prefix: '/dashboard/pemeriksaan', title: 'Pemeriksaan' },
  { prefix: '/dashboard/terapi', title: 'Terapi' },
  { prefix: '/dashboard/laporan', title: 'Laporan' },
  { prefix: '/dashboard/pengaturan', title: 'Akun' },
  { prefix: '/dashboard', title: 'Klinik RSJ' },
];

function formatJakartaClock(): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}

export function GlassNavbar({
  user,
  children,
}: {
  user: CurrentUserContext;
  children?: ReactNode;
}) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [jakartaTime, setJakartaTime] = useState<string>('');
  const menuOpen = openPath === pathname;
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visibleSidebarItems = SIDEBAR_ITEMS.filter((item) =>
    item.roles.includes(user.role)
  );
  const visibleDockItems = MOBILE_DOCK_ITEMS.filter((item) =>
    item.roles.includes(user.role)
  );
  const dockGridClass =
    visibleDockItems.length === 4 ? 'grid-cols-4' : 'grid-cols-5';
  const groups: Array<NavItem['group']> = [
    'Utama',
    'Pelayanan',
    'Master',
    'Sistem',
  ];

  const backTarget = getSubpageBackTarget(pathname);
  const centeredTitle =
    COLLAPSING_TITLES.find((t) => pathname.startsWith(t.prefix))?.title ??
    'Klinik RSJ';

  useEffect(() => {
    const updateClock = () => setJakartaTime(formatJakartaClock());
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenPath(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenPath(null);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <>
      {/* Desktop macOS / iPadOS Translucent Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-64 bg-surface/85 backdrop-blur-2xl backdrop-saturate-[180%] border-r border-hairline z-30 transition-transform duration-200 print:hidden ${
          collapsed ? 'md:-translate-x-full' : 'md:translate-x-0'
        }`}
      >
        <div className="h-14 px-4 border-b border-hairline flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo variant="mark" size="md" priority />
            <span className="text-sm font-bold tracking-tight text-ink whitespace-nowrap truncate">
              Rumah Sakit Jiwa
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Tutup menu"
            aria-label="Tutup menu"
            className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
          aria-label="Navigasi utama"
        >
          {groups.map((group) => {
            const groupItems = visibleSidebarItems.filter(
              (item) => item.group === group
            );
            if (groupItems.length === 0) return null;
            return (
              <div key={group}>
                <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    const active = isPathActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                          active
                            ? 'bg-blue-600/12 text-clinical font-semibold'
                            : 'text-ink-secondary hover:text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {renderNavIcon(
                          item.iconKey,
                          `w-4 h-4 shrink-0 ${
                            active ? 'text-clinical' : 'text-ink-muted'
                          }`
                        )}
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-hairline">
          <div className="flex items-center gap-2 p-2 rounded-2xl bg-recessed">
            <Link
              href="/dashboard/pengaturan"
              className="flex items-center gap-2.5 flex-1 min-w-0 group"
            >
              <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink truncate group-hover:text-clinical">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
            </Link>
            <ThemeQuickToggle compact />
            <form action={logoutAction}>
              <button
                type="submit"
                title="Keluar"
                aria-label="Keluar"
                className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full text-ink-muted hover:text-red-500 hover:bg-surface transition-colors duration-150 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* iOS Collapsing Translucent Top Bar */}
      <header
        className={`sticky top-0 z-30 h-14 transition-[margin,colors] duration-200 print:hidden ${
          collapsed ? 'md:ml-0' : 'md:ml-64'
        } ${
          scrolled
            ? 'bg-surface/90 backdrop-blur-2xl backdrop-saturate-[180%] border-b border-hairline shadow-[0_1px_6px_rgba(15,23,42,0.04)]'
            : 'bg-surface/80 backdrop-blur-2xl backdrop-saturate-[180%] border-b border-hairline'
        }`}
      >
        <div className="w-full max-w-[1680px] mx-auto px-4 md:px-6 lg:px-8 h-full flex items-center justify-between gap-3 relative">
          {/* Left: Sidebar toggle + Connected | Time Jakarta on desktop, or mobile brand/back */}
          <div className="flex items-center gap-2.5 min-w-0 z-10">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? 'Buka menu' : 'Tutup menu'}
              aria-label={collapsed ? 'Buka menu' : 'Tutup menu'}
              className="hidden md:inline-flex whitespace-nowrap shrink-0 items-center justify-center w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            {backTarget ? (
              <Link
                href={backTarget.href}
                className="md:hidden whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-0.5 h-8 pl-1.5 pr-2.5 rounded-full text-xs font-semibold text-clinical bg-glass hover:bg-surface border border-hairline shadow-[0_1px_4px_rgba(15,23,42,0.05)] transition-all duration-150"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{backTarget.label}</span>
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="md:hidden whitespace-nowrap shrink-0 inline-flex items-center gap-2"
              >
                <BrandLogo variant="mark" size="sm" priority />
                <span className="text-[13px] font-bold tracking-tight text-ink">
                  RS Jiwa
                </span>
              </Link>
            )}

            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-ink-secondary tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                Connected
              </span>
              <span className="text-ink-muted">|</span>
              <span>
                {jakartaTime ? `${jakartaTime} WIB` : 'Time Jakarta'}
              </span>
            </div>
          </div>

          {/* Center: Compact Title (visible after scrolling on mobile) */}
          <div
            className={`md:hidden absolute inset-x-16 text-center pointer-events-none transition-opacity duration-150 ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span className="text-[15px] font-semibold text-ink truncate block">
              {centeredTitle}
            </span>
          </div>

          {/* Right: Single Compact Circular Glass Account Avatar */}
          <div className="relative shrink-0 z-10" ref={menuRef}>
            <button
              type="button"
              onClick={() =>
                setOpenPath((prev) => (prev === pathname ? null : pathname))
              }
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Menu akun"
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-glass hover:bg-surface active:scale-[0.96] border border-glass-edge shadow-[0_2px_10px_rgba(15,23,42,0.08)] backdrop-blur-2xl backdrop-saturate-[180%] transition-all duration-150 cursor-pointer"
            >
              <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="xs" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="anim-pop absolute right-0 mt-2 w-72 rounded-[20px] bg-elevated/95 backdrop-blur-2xl backdrop-saturate-[180%] border border-hairline shadow-[0_16px_42px_rgba(15,23,42,0.22)] p-2 z-50"
              >
                <div className="px-3 py-2.5 border-b border-hairline flex items-center gap-2.5">
                  <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink truncate">
                        {user.fullName}
                      </p>
                      <Badge tone={ROLE_TONE[user.role]} className="shrink-0">
                        {ROLE_LABELS[user.role]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="py-1.5 space-y-0.5">
                  <ThemeQuickToggle />

                  <Link
                    href="/dashboard/pengaturan"
                    role="menuitem"
                    onClick={() => setOpenPath(null)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                  >
                    <span className="flex items-center gap-2.5">
                      <Settings className="w-4 h-4 text-ink-muted" />
                      Akun &amp; Pengaturan
                    </span>
                    <ChevronRight className="w-4 h-4 text-ink-muted" />
                  </Link>

                  {(user.role === 'admin' || user.role === 'dokter') && (
                    <Link
                      href="/dashboard/dokter"
                      role="menuitem"
                      onClick={() => setOpenPath(null)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                    >
                      <span className="flex items-center gap-2.5">
                        <UserCog className="w-4 h-4 text-ink-muted" />
                        Master Dokter
                      </span>
                      <ChevronRight className="w-4 h-4 text-ink-muted" />
                    </Link>
                  )}

                  {user.role === 'admin' && (
                    <>
                      <Link
                        href="/dashboard/admin"
                        role="menuitem"
                        onClick={() => setOpenPath(null)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-ink-muted" />
                          Kelola Staf
                        </span>
                        <ChevronRight className="w-4 h-4 text-ink-muted" />
                      </Link>
                      <Link
                        href="/dashboard/admin/database"
                        role="menuitem"
                        onClick={() => setOpenPath(null)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                      >
                        <span className="flex items-center gap-2.5">
                          <Database className="w-4 h-4 text-clinical" />
                          Database &amp; ERD
                        </span>
                        <ChevronRight className="w-4 h-4 text-ink-muted" />
                      </Link>
                    </>
                  )}
                </div>

                <div className="pt-1.5 border-t border-hairline">
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      role="menuitem"
                      className="whitespace-nowrap shrink-0 w-full flex items-center justify-start gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-red-50/90 dark:hover:bg-red-950/50 transition-colors duration-150 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Keluar
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {children && (
        <main
          className={`transition-[padding] duration-200 ${
            collapsed ? 'md:pl-0' : 'md:pl-64'
          }`}
        >
          <div className="w-full max-w-[1680px] mx-auto px-4 pt-4 pb-28 md:px-6 lg:px-8 md:pt-6 md:pb-10 anim-enter">
            {children}
          </div>
        </main>
      )}

      {/* True iOS Liquid Glass Floating Dock */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-3 inset-x-4 z-50 h-[62px] rounded-full bg-glass backdrop-blur-2xl backdrop-saturate-[180%] border border-glass-edge shadow-[0_12px_36px_rgba(15,23,42,0.18)] px-2 flex items-center print:hidden"
      >
        <div className={`grid ${dockGridClass} gap-1 w-full pb-safe`}>
          {visibleDockItems.map((item) => {
            const active = isPathActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 h-[48px] px-1 rounded-full text-[11px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-blue-600/12 text-clinical font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {renderNavIcon(item.iconKey, 'w-[18px] h-[18px]')}
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
