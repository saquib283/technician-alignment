import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/shared/sidebar';
import { GlobalBackground } from '@/components/shared/global-background';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { NotificationBell } from '@/components/shared/notification-bell';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] relative overflow-hidden">
      <GlobalBackground />

      <div className="relative z-10 flex h-full">
        <Sidebar user={{ name: session.user.name || 'User', role: session.user.role }} />
        
        <main className="transition-all duration-300 md:ms-64 min-h-screen relative flex flex-col w-full">
          {/* Header actions - absolutely positioned to not disrupt content flow */}
          <div className="absolute top-4 end-4 md:top-8 md:end-8 z-50">
            <NotificationBell />
          </div>
          <div className="p-4 md:p-8 pt-16 md:pt-8 max-w-7xl mx-auto w-full flex-1 relative z-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
