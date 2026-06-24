'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Loader2, Upload, FileText } from 'lucide-react';
import { uploadInvoiceAction } from '@/actions/billing';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface Props {
  vendorId: string;
  job: {
    id: string;
    description: string;
    outlet: { name: string } | null;
  };
}

export function VendorInvoiceModal({ vendorId, job }: Props) {
  const t = useTranslations('VendorInvoices');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please upload an invoice document');
      return;
    }

    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append('vendorId', vendorId);
    formData.append('type', 'VendorInvoice');
    formData.append('file', file);
    
    try {
      const res = await uploadInvoiceAction(job.id, formData);
      if (res.success) {
        toast.success('Invoice uploaded successfully');
        setIsOpen(false);
        setFile(null);
      } else {
        toast.error(res.error || 'Failed to upload invoice');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={
        <Button size="sm" variant="outline" className="font-semibold text-brand-700 border-brand-200 hover:bg-brand-50 shadow-sm h-8">
          <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload Invoice
        </Button>
      } />
      <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden border-slate-200">
        <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200">
          <DialogTitle className="text-lg font-semibold font-heading text-slate-900 tracking-tight">{t('createInvoice')}</DialogTitle>
          <p className="text-sm text-slate-500 mt-1">{t('createInvoiceDesc')}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-brand-50/50 border border-brand-100 rounded-xl p-4 flex items-start gap-3">
            <div className="mt-0.5 p-2 bg-brand-100 text-brand-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-brand-600 uppercase tracking-wider mb-0.5">{t('selectedJob')}</p>
              <p className="text-sm font-semibold text-slate-900">{job.outlet?.name || t('unknownOutlet')}</p>
              <p className="text-xs text-slate-600 truncate max-w-[380px] mt-0.5">{job.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="amount" className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Amount (₹) <span className="text-red-500">*</span></label>
              <Input id="amount" name="amount" type="number" step="0.01" min="0" required placeholder="0.00" disabled={isLoading} className="bg-white border-slate-200 font-medium" />
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{t('referenceNotes')}</label>
              <Input id="description" name="description" placeholder={t('referenceNotes')} disabled={isLoading} className="bg-white border-slate-200" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center justify-between">
              <span>{t('uploadInvoiceDoc')} <span className="text-red-500">*</span></span>
              <span className="text-[9px] normal-case tracking-normal text-slate-400 font-medium">{t('requiredFormat')}</span>
            </label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-200 border-dashed rounded-lg cursor-pointer bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition-all group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-slate-500">
                  <div className="bg-white p-3 rounded-full shadow-sm border border-slate-100 mb-3 group-hover:scale-105 transition-transform">
                    <Upload className="w-5 h-5 text-brand-500" />
                  </div>
                  {file ? (
                    <p className="text-sm font-semibold text-slate-800">{file.name}</p>
                  ) : (
                    <p className="text-sm text-slate-600"><span className="font-semibold text-brand-600">{t('clickToUpload')}</span> {t('orDragAndDrop')}</p>
                  )}
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".pdf,image/*" 
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  disabled={isLoading}
                />
              </label>
            </div>
          </div>
          
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-2">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading} className="font-semibold">{t('cancel')}</Button>
            <Button type="submit" disabled={isLoading || !file} className="font-semibold shadow-sm">
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              {isLoading ? t('saving') : t('createInvoice')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
