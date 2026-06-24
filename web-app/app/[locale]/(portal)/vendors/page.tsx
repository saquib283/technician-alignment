import { prisma } from '@/lib/prisma';
import { getTranslations } from 'next-intl/server';
import { Plus, Store } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { VendorsClient } from './VendorsClient';
import { auth } from '@/lib/auth';

import { Prisma } from '@prisma/client';

export default async function VendorsPage() {
  const t = await getTranslations('Vendors');
  
  const session = await auth();
  if (!session?.user) return null;

  const whereClause: any = session.user.role === 'outlet' 
    ? { OR: [{ isGlobal: true }, { outletId: session.user.outletId || undefined }] }
    : {};

  const vendors = await prisma.vendor.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { users: true, amcContracts: true, jobs: true, documents: true }
      }
    }
  });

  return (
    <div className="space-y-10 animate-fade-in max-w-7xl mx-auto pb-12">
      {/* Header Section */}
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Store size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">Vendors</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                Manage external vendor organizations, technicians, and AMC contracts.
              </p>
            </div>
          </div>
          <Link href="/vendors/new">
            <Button className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-sm transition-all h-10 px-5 rounded-lg font-medium text-sm cursor-pointer border border-transparent shrink-0 text-white">
              <Plus size={16} /> Add Vendor
            </Button>
          </Link>
        </div>
      </div>

      <VendorsClient vendors={vendors} user={session.user} />
    </div>
  );
}
