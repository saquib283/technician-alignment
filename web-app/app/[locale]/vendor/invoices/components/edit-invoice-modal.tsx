'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Loader2, Upload, FileText, Pencil } from 'lucide-react';
import { updateInvoiceAction } from '@/actions/update-invoice';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface Props {
  invoice: {
    id: string;
    amount: number | null;
    description: string | null;
    fileUrl: string;
    job: {
      outlet: { name: string } | null;
      description: string;
    }
  };
}

export function EditInvoiceModal({ invoice }: Props) {
  const t = useTranslations('VendorInvoices');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    
    if (file) {
      formData.append('file', file);
    }
    
    try {
      const res = await updateInvoiceAction(invoice.id, formData);
      if (res.success) {
        toast.success('Invoice updated successfully');
        setIsOpen(false);
        setFile(null);
      } else {
        toast.error(res.error || 'Failed to update invoice');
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
        <button className="text-brand-600 hover:text-brand-700 text-sm font-semibold hover:underline mr-4 inline-flex items-center">
           {t('edit')}
        </button>
      } />
      <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden border-slate-200">
        <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200">
          <DialogTitle className="text-lg font-semibold font-heading text-slate-900 tracking-tight">{t('editInvoice')}</DialogTitle>
          <p className="text-sm text-slate-500 mt-1">{t('editInvoiceDesc')}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-brand-50/50 border border-brand-100 rounded-xl p-4 flex items-start gap-3">
            <div className="mt-0.5 p-2 bg-brand-100 text-brand-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-brand-600 uppercase tracking-wider mb-0.5">{t('selectedJob')}</p>
              <p className="text-sm font-semibold text-slate-900">{invoice.job.outlet?.name || t('unknownOutlet')}</p>
              <p className="text-xs text-slate-600 truncate max-w-[380px] mt-0.5">{invoice.job.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="amount" className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Amount (₹)</label>
              <Input id="amount" name="amount" type="number" step="0.01" min="0" defaultValue={invoice.amount || ''} required placeholder="0.00" disabled={isLoading} className="bg-white border-slate-200 font-medium" />
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{t('referenceNotes')}</label>
              <Input id="description" name="description" defaultValue={invoice.description || ''} placeholder={t('referenceNotes')} disabled={isLoading} className="bg-white border-slate-200" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center justify-between">
              <span>{t('replaceInvoiceDoc')}</span>
              <span className="text-[9px] normal-case tracking-normal text-slate-400 font-medium">{t('optionalFormat')}</span>
            </label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-200 border-dashed rounded-lg cursor-pointer bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition-all group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-slate-500">
                  <div className="bg-white p-3 rounded-full shadow-sm border border-slate-100 mb-3 group-hover:scale-105 transition-transform">
                    <Upload className="w-5 h-5 text-brand-500" />
                  </div>
                  <p className="text-sm font-medium">
                    {file ? file.name : <><span className="text-brand-600 font-semibold">{t('clickToUpload')}</span> {t('orDragAndDrop')}</>}
                  </p>
                  {!file && <p className="text-xs text-slate-400 mt-1">{t('leaveEmptyToKeep')}</p>}
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".pdf,image/png,image/jpeg"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected && selected.size > 10 * 1024 * 1024) {
                      toast.error('File must be less than 10MB');
                      e.target.value = '';
                      return;
                    }
                    setFile(selected || null);
                  }}
                  disabled={isLoading}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading} className="border-slate-200 font-semibold">
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading} className="bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-sm">
              {isLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t('saving')}</> : t('saveChanges')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
