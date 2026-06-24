'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useSession } from 'next-auth/react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Building2, Store, CalendarDays, IndianRupee, Loader2, Upload, X, Search, ChevronDown, Check } from 'lucide-react';
import { uploadAmcDocumentAction } from '@/actions/amc';

export function CreateAmcModal({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const t = useTranslations('AMC');
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const isOps = session?.user?.role !== 'outlet';

  const [formData, setFormData] = useState({
    outletIds: (isOps ? [] : (session?.user?.outletId ? [session.user.outletId] : [])) as string[],
    isGlobal: false,
    vendorId: '',
    contractName: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(new Date().setFullYear(new Date().getFullYear() + 1)), 'yyyy-MM-dd'),
    contractValue: '',
    totalServices: '10',
    terms: '',
    notes: '',
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [outletSearch, setOutletSearch] = useState('');
  const [isOutletDropdownOpen, setIsOutletDropdownOpen] = useState(false);

  const { data: outletsData } = useQuery<any>({
    queryKey: ['outlets'],
    queryFn: () => api.get('/outlets?limit=100'),
    enabled: isOps && open,
  });
  const outlets = Array.isArray(outletsData) ? outletsData : [];

  const { data: vendorsData } = useQuery<any>({
    queryKey: ['vendors', 'active'],
    queryFn: () => api.get('/vendors?active=true'),
    enabled: open,
  });
  const vendors = Array.isArray(vendorsData) ? vendorsData : [];

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/amc', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amc'] });
      toast.success(t('success'));
      onOpenChange(false);
      // Reset form
      setFormData({
        ...formData,
        isGlobal: false,
        outletIds: isOps ? [] : (session?.user?.outletId ? [session.user.outletId] : []),
        vendorId: '',
        contractName: '',
        contractValue: '',
        totalServices: '10',
        terms: '',
        notes: '',
      });
      setSelectedFiles([]);
      setOutletSearch('');
    },
    onError: () => {
      toast.error(t('error'));
    },
    onSettled: () => setLoading(false)
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const documentUrls: string[] = [];
      for (const file of selectedFiles) {
        const fileData = new FormData();
        fileData.append('file', file);
        const res = await uploadAmcDocumentAction(fileData);
        if (res.success && res.url) {
          documentUrls.push(res.url);
        } else {
          toast.error(`Failed to upload ${file.name}`);
        }
      }

      mutation.mutate({
        ...formData,
        vendorId: formData.vendorId,
        contractValue: parseFloat(formData.contractValue),
        totalServices: parseInt(formData.totalServices, 10),
        documentUrls,
      });
    } catch (error) {
      setLoading(false);
      toast.error('Error preparing request');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden rounded-xl border border-slate-200/60 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] bg-white">
        {/* Subtle top accent line */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand-500 to-brand-600" />
        
        <DialogHeader className="p-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-slate-50 text-slate-700 rounded-lg border border-slate-200/60 shadow-sm">
              <FileText size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold font-heading text-slate-900 tracking-tight">{t('createContract')}</DialogTitle>
              <DialogDescription className="text-slate-500 text-sm mt-0.5">{t('description')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          
          {/* Main Info Section */}
          <div className="space-y-4 bg-slate-50/50 p-5 rounded-lg border border-slate-200/60">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
              Core Details
            </h4>
            
            <div className="space-y-2">
              <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Contract Name <span className="text-red-500">*</span></Label>
              <Input
                required
                placeholder="e.g. Annual HVAC Maintenance"
                value={formData.contractName}
                onChange={e => setFormData({ ...formData, contractName: e.target.value })}
                className="h-10 rounded-md border-slate-200 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isOps ? (
                <div className="space-y-3 col-span-full mt-2">
                  <div className="space-y-2">
                    <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Select Outlets <span className="text-red-500">*</span></Label>
                    
                    <Popover open={isOutletDropdownOpen} onOpenChange={setIsOutletDropdownOpen}>
                      <PopoverTrigger 
                        className="flex items-center w-full justify-between h-10 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-sm text-slate-700 font-normal shadow-sm transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Store size={16} className="text-slate-400 shrink-0" />
                          <span className="truncate">
                            {formData.isGlobal 
                              ? <span className="text-brand-700 font-semibold flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-brand-500 rounded-full"></div>Global Contract</span>
                              : formData.outletIds.length === 0 
                                ? <span className="text-slate-400">Select outlets</span> 
                                : `${formData.outletIds.length} outlet(s) selected`}
                          </span>
                        </div>
                        <ChevronDown size={16} className="text-slate-400 shrink-0" />
                      </PopoverTrigger>
                      <PopoverContent className="w-[340px] p-0 rounded-xl shadow-lg border-slate-200 z-[110]" align="start">
                        <div className="flex flex-col border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
                          <label className={`flex items-center gap-3 p-3 cursor-pointer transition-colors border-b border-slate-100 ${formData.isGlobal ? 'bg-brand-50/50' : 'hover:bg-slate-100/50'}`}>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${formData.isGlobal ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300 bg-white'}`}>
                              {formData.isGlobal && <Check size={12} strokeWidth={3} />}
                            </div>
                            <div className="flex flex-col flex-1">
                              <span className={`text-sm font-semibold ${formData.isGlobal ? 'text-brand-800' : 'text-slate-800'}`}>Global Contract</span>
                              <span className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Applies to all current & future</span>
                            </div>
                            <input 
                              type="checkbox"
                              className="hidden"
                              checked={formData.isGlobal}
                              onChange={e => {
                                if (e.target.checked) {
                                  setFormData({ ...formData, isGlobal: true, outletIds: [] });
                                } else {
                                  setFormData({ ...formData, isGlobal: false });
                                }
                              }}
                            />
                          </label>

                          <div className="flex items-center px-3 py-2">
                            <Search size={16} className="text-slate-400 shrink-0" />
                            <input 
                              placeholder="Or search specific outlets..."
                              className="flex-1 bg-transparent border-none outline-none focus:ring-0 text-sm px-2 text-slate-800 placeholder:text-slate-400"
                              value={outletSearch}
                              onChange={(e) => setOutletSearch(e.target.value)}
                              disabled={formData.isGlobal}
                            />
                            {outletSearch && !formData.isGlobal && (
                              <button onClick={() => setOutletSearch('')} className="text-slate-400 hover:text-slate-600">
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        <div className={`max-h-[240px] overflow-y-auto custom-scrollbar p-1 transition-opacity duration-200 ${formData.isGlobal ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                          {outlets.filter((o: any) => o.name.toLowerCase().includes(outletSearch.toLowerCase()) || o.code?.toLowerCase().includes(outletSearch.toLowerCase())).length === 0 ? (
                            <p className="text-slate-500 italic text-sm p-4 text-center">No outlets found.</p>
                          ) : (
                            outlets
                              .filter((o: any) => o.name.toLowerCase().includes(outletSearch.toLowerCase()) || o.code?.toLowerCase().includes(outletSearch.toLowerCase()))
                              .map((o: any) => (
                                <label key={o.id} className={`flex items-center gap-3 p-2.5 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors ${formData.outletIds.includes(o.id) ? 'bg-brand-50/50' : ''}`}>
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${formData.outletIds.includes(o.id) ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300 bg-white'}`}>
                                    {formData.outletIds.includes(o.id) && <Check size={12} strokeWidth={3} />}
                                  </div>
                                  <div className="flex flex-col flex-1 truncate">
                                    <span className="text-sm font-medium text-slate-800 truncate">{o.name}</span>
                                    {o.code && <span className="text-[11px] text-slate-400 uppercase tracking-wider">{o.code}</span>}
                                  </div>
                                  <input 
                                    type="checkbox"
                                    className="hidden"
                                    checked={formData.outletIds.includes(o.id)}
                                    onChange={e => {
                                      if (e.target.checked) {
                                        setFormData({ ...formData, outletIds: [...formData.outletIds, o.id], isGlobal: false });
                                      } else {
                                        setFormData({ ...formData, outletIds: formData.outletIds.filter(id => id !== o.id) });
                                      }
                                    }}
                                  />
                                </label>
                              ))
                          )}
                        </div>
                        
                        {!formData.isGlobal && formData.outletIds.length > 0 && (
                          <div className="p-2 border-t border-slate-100 bg-slate-50 rounded-b-xl flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-500 ml-2">{formData.outletIds.length} selected</span>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-600 hover:bg-brand-100 hover:text-brand-700" onClick={(e) => { e.preventDefault(); setFormData({...formData, outletIds: []}); }}>Clear all</Button>
                          </div>
                        )}
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              ) : null}
              
              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Vendor <span className="text-red-500">*</span></Label>
                <Select value={formData.vendorId || ''} onValueChange={(val) => setFormData({ ...formData, vendorId: val || '' })} required>
                  <SelectTrigger className="h-10 rounded-md border-slate-200 bg-white">
                    <div className="flex items-center gap-2 text-slate-700 w-full overflow-hidden">
                      <Building2 size={16} className="text-slate-400 shrink-0" />
                      <span className="truncate">{formData.vendorId ? (vendors.find((v: any) => v.id === formData.vendorId)?.name || 'No Vendor') : <span className="text-slate-400">Select vendor</span>}</span>
                    </div>
                  </SelectTrigger>
                  <SelectContent className="rounded-md z-[110]">
                    {vendors.map((v: any) => (
                      <SelectItem key={v.id} value={v.id} label={v.name} className="rounded-sm">{v.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Configuration Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4 bg-slate-50/50 p-5 rounded-lg border border-slate-200/60">
               <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                 Validity
               </h4>
               <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">{t('startDate')} <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input 
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                    className="h-10 rounded-md pl-9 border-slate-200 bg-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">{t('endDate')} <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input 
                    type="date"
                    required
                    value={formData.endDate || ''}
                    onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                    className="h-10 rounded-md pl-9 border-slate-200 bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 bg-slate-50/50 p-5 rounded-lg border border-slate-200/60">
               <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                 Quota & Value
               </h4>
               <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Contract Value <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <IndianRupee size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input 
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.contractValue}
                    onChange={e => setFormData({ ...formData, contractValue: e.target.value })}
                    className="h-10 rounded-md pl-9 border-slate-200 bg-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">{t('totalServices')} <span className="text-red-500">*</span></Label>
                <Input 
                  type="number"
                  min="1"
                  required
                  placeholder={t('totalServicesPlaceholder')}
                  value={formData.totalServices}
                  onChange={e => setFormData({ ...formData, totalServices: e.target.value })}
                  className="h-10 rounded-md border-slate-200 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Terms & Notes Section */}
          <div className="space-y-4 bg-slate-50/50 p-5 rounded-lg border border-slate-200/60">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
              Additional Information
            </h4>
            <div className="space-y-2">
              <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Terms <span className="text-red-500">*</span></Label>
              <Textarea
                required
                placeholder="Contract terms and conditions..."
                rows={3}
                value={formData.terms}
                onChange={e => setFormData({ ...formData, terms: e.target.value })}
                className="resize-none rounded-md border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Notes <span className="text-slate-400 font-normal normal-case">(optional)</span></Label>
              <Textarea
                placeholder="Any additional notes..."
                rows={2}
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                className="resize-none rounded-md border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-2 mt-4">
              <Label className="text-slate-700 font-semibold text-xs uppercase tracking-wider">Proofs & Documents <span className="text-slate-400 font-normal normal-case">(optional)</span></Label>
              <Input
                type="file"
                multiple
                accept="image/*,application/pdf,.doc,.docx"
                onChange={(e) => {
                  if (e.target.files) {
                    setSelectedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                  }
                  // Reset input value to allow selecting the same file again if it was removed
                  e.target.value = '';
                }}
                className="h-11 rounded-md file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
              />
              {selectedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedFiles.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 bg-brand-50 text-brand-700 px-3 py-1.5 rounded-full text-xs font-semibold border border-brand-200/50 shadow-sm">
                      <FileText size={12} className="text-brand-500 shrink-0" />
                      <span className="truncate max-w-[150px]">{f.name}</span>
                      <button type="button" onClick={() => setSelectedFiles(prev => prev.filter((_, idx) => idx !== i))} className="hover:text-brand-900 transition-colors shrink-0 ml-1">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <Button 
              type="button" 
              variant="outline" 
              className="h-10 px-5 rounded-md font-medium border-slate-200 hover:bg-slate-50 text-slate-700"
              onClick={() => onOpenChange(false)}
            >
              {t('cancel')}
            </Button>
            <Button 
              type="submit" 
              disabled={loading} 
              className="h-10 px-6 rounded-md font-medium bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
            >
              {loading ? <Loader2 size={16} className="animate-spin mr-2" /> : <FileText size={16} className="mr-2" />}
              {loading ? t('saving') : 'Create Contract'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
