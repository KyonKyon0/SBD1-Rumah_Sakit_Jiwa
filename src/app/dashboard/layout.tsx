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
      <GlassNavbar user={user} />
      <main className="md:pl-64">
        <div className="w-full max-w-[1680px] mx-auto px-4 pt-4 pb-28 md:px-6 lg:px-8 md:pt-6 md:pb-10 anim-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
