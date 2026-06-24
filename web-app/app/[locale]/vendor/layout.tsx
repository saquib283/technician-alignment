import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/shared/sidebar';
import { GlobalBackground } from '@/components/shared/global-background';
import { NotificationBell } from '@/components/shared/notification-bell';
import { prisma } from '@/lib/prisma';
import { VendorTermsModal } from '@/components/vendor/VendorTermsModal';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

import { setRequestLocale } from 'next-intl/server';

export default async function VendorLayout({ children, params }: { children: React.ReactNode, params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'vendor') {
    redirect('/no-access');
  }

  const vendorId = (session.user as any).vendorId;
  
  if (!vendorId) {
    redirect('/no-access');
  }

  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId }
  });

  if (!vendor) {
    redirect('/no-access');
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] relative overflow-hidden">
      <GlobalBackground />
      {!vendor.termsAccepted && <VendorTermsModal vendorName={vendor.name} />}

      <div className="relative z-10 flex h-full">
        <Sidebar user={{ name: session.user.name || 'Vendor User', role: session.user.role }} />
        
        <main className="transition-all duration-300 md:ms-64 min-h-screen relative flex flex-col w-full">
          <div className="absolute top-4 end-4 md:top-8 md:end-8 z-50 flex items-center gap-3">
            <LanguageSwitcher />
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
