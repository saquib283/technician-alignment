import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { GlobalBackground } from '@/components/shared/global-background';
import { MobileAppBar } from '@/components/external-tech/mobile-app-bar';
import { MobileBottomNav } from '@/components/external-tech/mobile-bottom-nav';

export default async function ExternalTechLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'external_technician') {
    redirect('/no-access');
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] relative overflow-x-hidden pb-[80px] md:pb-0">
      <GlobalBackground />

      <div className="relative z-10 flex flex-col min-h-screen w-full max-w-lg mx-auto md:max-w-7xl shadow-2xl md:shadow-none bg-white md:bg-transparent">
        <MobileAppBar userName={session.user.name || 'External Tech'} />
        
        <main className="flex-1 w-full relative z-10 animate-fade-in bg-slate-50 md:bg-transparent">
          {children}
        </main>
        
        <MobileBottomNav />
      </div>
    </div>
  );
}
