import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { Settings, Building2 } from 'lucide-react';
import { VendorSettingsForm } from './components/settings-form';

export default async function VendorSettingsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    redirect('/login');
  }

  const vendor = await prisma.vendor.findUnique({
    where: { id: session.user.vendorId }
  });

  if (!vendor) redirect('/login');

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto py-8 space-y-8 px-4 sm:px-6 animate-fade-in">
      {/* HEADER */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
            <Settings size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">Company Settings</h1>
            <p className="text-slate-500 text-sm mt-1">Manage your organization&apos;s profile</p>
          </div>
        </div>
      </div>

      {/* FORM AREA */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden relative p-8">
        <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
          <Building2 className="text-slate-400" size={20} />
          <h2 className="text-lg font-bold text-slate-800">Profile Information</h2>
        </div>
        
        <VendorSettingsForm vendor={vendor} />
      </div>
    </div>
  );
}
