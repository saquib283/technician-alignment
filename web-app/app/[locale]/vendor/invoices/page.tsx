import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { FileText } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PendingJobsTable } from './components/pending-jobs-table';
import { EditInvoiceModal } from './components/edit-invoice-modal';
import { ViewInvoiceModal } from './components/view-invoice-modal';
import { getTranslations } from 'next-intl/server';
import { translateData } from '@/lib/ai/translate-data';

export default async function VendorInvoicesPage(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    redirect('/login');
  }

  const t = await getTranslations('VendorInvoices');

  const invoices = await prisma.invoice.findMany({
    where: { vendorId: session.user.vendorId },
    include: {
      job: { select: { description: true, outlet: { select: { name: true } }, payment: { include: { documents: true } }, amcContract: { select: { contractName: true, contractNumber: true } } } }
    },
    orderBy: { createdAt: 'desc' },
  });

  const completedJobs = await prisma.job.findMany({
    where: { 
      vendorId: session.user.vendorId, 
      state: 'Completed',
      invoices: { none: {} } // Only jobs without invoices
    },
    select: { id: true, description: true, outlet: { select: { name: true } } },
    orderBy: { updatedAt: 'desc' }
  });

  let finalInvoices = invoices;
  let finalCompletedJobs = completedJobs;

  if (params.locale !== 'en') {
    finalInvoices = await translateData(invoices, params.locale, ['description', 'name']);
    finalCompletedJobs = await translateData(completedJobs, params.locale, ['description', 'name']);
  }

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto py-8 space-y-8 px-4 sm:px-6 animate-fade-in">
      {/* HEADER */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
              <FileText size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">{t('title')}</h1>
              <p className="text-slate-500 text-sm mt-1">{t('subtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="pending" className="w-full space-y-6">
        <div className="border-b border-slate-200">
          <TabsList variant="line" className="w-full sm:w-auto justify-start border-b-0 pb-0">
            <TabsTrigger value="pending" className="flex-none px-4 pb-3 pt-3 font-semibold text-slate-500 hover:text-slate-900 data-active:text-brand-600 after:bg-brand-500">
              {t('pendingInvoices')} 
              <span className="ml-2 bg-slate-100 text-slate-600 group-data-active:bg-brand-50 group-data-active:text-brand-600 py-0.5 px-2 rounded-full text-[10px] font-bold transition-colors">
                {finalCompletedJobs.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex-none px-4 pb-3 pt-3 font-semibold text-slate-500 hover:text-slate-900 data-active:text-brand-600 after:bg-brand-500">
              {t('invoiceHistory')} 
              <span className="ml-2 bg-slate-100 text-slate-600 group-data-active:bg-brand-50 group-data-active:text-brand-600 py-0.5 px-2 rounded-full text-[10px] font-bold transition-colors">
                {finalInvoices.length}
              </span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pending" className="m-0 focus-visible:outline-none">
          <PendingJobsTable vendorId={session.user.vendorId} completedJobs={finalCompletedJobs as any} />
        </TabsContent>

        <TabsContent value="history" className="m-0 focus-visible:outline-none">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[700px]">
                <thead className="bg-slate-50/90 border-b border-slate-200/60">
                  <tr>
                    <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-32">{t('date')}</th>
                    <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('job')}</th>
                    <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('description')}</th>
                    <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end w-32">{t('amount')}</th>
                    <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end w-24">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {finalInvoices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500 text-sm font-medium">
                        {t('noInvoicesFound')}
                      </td>
                    </tr>
                  )}
                  {finalInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 text-sm text-slate-600 font-medium">
                        {format(new Date(invoice.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="py-4 px-6">
                        <p className="font-semibold text-slate-900 text-sm">{invoice.job.outlet?.name || 'Unknown Outlet'}</p>
                        <p className="text-xs text-slate-500 truncate max-w-[250px]">{invoice.job.description}</p>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-600 truncate max-w-[200px]">
                        {invoice.description || '-'}
                      </td>
                      <td className="py-4 px-6 text-end">
                        <span className="font-bold text-slate-900">
                          {invoice.amount ? `₹${invoice.amount.toLocaleString()}` : '-'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-end">
                        <div className="flex items-center justify-end gap-3">
                          <ViewInvoiceModal invoice={invoice as any} />
                          <EditInvoiceModal invoice={invoice as any} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
