import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth';
import { GlassNavbar } from '@/components/ui/GlassNavbar';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <GlassNavbar user={user}>{children}</GlassNavbar>
    </div>
  );
}
