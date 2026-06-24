'use client';

import { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Upload, MoreHorizontal, ArrowUpDown, Download, FileSpreadsheet, MapPin, Building, QrCode } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Outlet } from '@/types';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

type SortField = 'createdAt' | 'name' | 'active';
type SortDir = 'asc' | 'desc';

const CSV_TEMPLATE = `name,code,address,city,state,pincode,lat,long,contactPerson,primaryPhone,secondaryPhone,email,geoFenceRadius
"Connaught Place","DEL-CP-01","Block A, Inner Circle","New Delhi","Delhi","110001",28.6315,77.2167,"Rajesh Sharma","9876543210","","cp@mysteryrooms.com",100`;

export default function OutletsPage() {
  const t = useTranslations('Outlets');
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [qrOutlet, setQrOutlet] = useState<Outlet | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  
  const { data: outlets, isLoading } = useQuery<Outlet[]>({
    queryKey: ['outlets'],
    queryFn: () => api.get('/outlets'),
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Extract unique cities and states for filter dropdowns
  const cities = useMemo(() => {
    const set = new Set(outlets?.map(o => o.city).filter(Boolean) || []);
    return Array.from(set).sort();
  }, [outlets]);

  const states = useMemo(() => {
    const set = new Set(outlets?.map(o => o.state).filter(Boolean) || []);
    return Array.from(set).sort();
  }, [outlets]);

  const filteredOutlets = useMemo(() => {
    const result = outlets?.filter(o => {
      // Text search
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        if (!o.name?.toLowerCase().includes(q) && !o.code?.toLowerCase().includes(q)) return false;
      }
      // City filter
      if (cityFilter !== 'all' && o.city !== cityFilter) return false;
      // State filter
      if (stateFilter !== 'all' && o.state !== stateFilter) return false;
      return true;
    }) || [];

    // Sort
    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'createdAt') {
        cmp = new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime();
      } else if (sortField === 'name') {
        cmp = (a.name || '').localeCompare(b.name || '');
      } else if (sortField === 'active') {
        cmp = Number(a.active) - Number(b.active);
      }
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return result;
  }, [outlets, searchTerm, cityFilter, stateFilter, sortField, sortDir]);

  // Apply pagination
  const paginatedOutlets = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOutlets.slice(start, start + itemsPerPage);
  }, [filteredOutlets, currentPage]);

  const totalPages = Math.ceil(filteredOutlets.length / itemsPerPage);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'outlet_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadQr = async () => {
    if (!qrOutlet) return;
    try {
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/external-register/${qrOutlet.id}` : '')}`;
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `qr_${qrOutlet.name.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Failed to download QR code', err);
      toast.error('Failed to download QR code');
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) {
        toast.error(t('csvErrorMissing'));
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      const rows = lines.slice(1);
      let successCount = 0;
      let errorCount = 0;

      for (const row of rows) {
        // Simple CSV parsing (handles quoted fields)
        const values: string[] = [];
        let current = '';
        let inQuotes = false;
        for (const char of row) {
          if (char === '"') { inQuotes = !inQuotes; continue; }
          if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; continue; }
          current += char;
        }
        values.push(current.trim());

        const record: Record<string, string> = {};
        headers.forEach((h, i) => { record[h] = values[i] || ''; });

        try {
          const formData = new FormData();
          formData.append('name', record.name || '');
          formData.append('code', record.code || '');
          formData.append('address', record.address || '');
          formData.append('city', record.city || '');
          formData.append('state', record.state || '');
          formData.append('pincode', record.pincode || '');
          formData.append('lat', record.lat || '0');
          formData.append('long', record.long || '0');
          formData.append('contactPerson', record.contactPerson || '');
          formData.append('primaryPhone', record.primaryPhone || '');
          formData.append('secondaryPhone', record.secondaryPhone || '');
          formData.append('email', record.email || '');
          formData.append('geoFenceRadius', record.geoFenceRadius || '100');
          formData.append('active', 'true');
          // Default operating hours
          ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].forEach(day => {
            formData.append(`operatingHours.${day}.start`, '09:00');
            formData.append(`operatingHours.${day}.end`, '18:00');
          });

          const { createOutletAction } = await import('@/actions/outlets');
          const res = await createOutletAction(formData);
          if (res.success) successCount++;
          else errorCount++;
        } catch {
          errorCount++;
        }
      }

      queryClient.invalidateQueries({ queryKey: ['outlets'] });
      toast.success(t('importSuccess', { successCount }) + (errorCount > 0 ? t('importFailed', { errorCount }) : ''));
      setBulkImportOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(t('failedToParseCsv'));
    } finally {
      setIsImporting(false);
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  };

  const exportCsv = () => {
    if (!filteredOutlets.length) { toast.error(t('noOutletsToExport')); return; }
    const headers = ['Name','Code','Address','City','State','Pincode','Lat','Long','Contact Person','Primary Phone','Secondary Phone','Email','Geo-Fence Radius','Status','Created'];
    const csvRows = [headers.join(',')];
    filteredOutlets.forEach(o => {
      csvRows.push([
        `"${o.name}"`,`"${o.code}"`,`"${o.address}"`,`"${o.city}"`,`"${o.state}"`,
        `"${o.pincode}"`,o.lat,o.long,`"${o.contactPerson}"`,`"${o.primaryPhone}"`,
        `"${o.secondaryPhone || ''}"`,`"${o.email}"`,o.geoFenceRadius,
        o.active ? t('active') : t('inactive'),new Date(o.createdAt!).toLocaleDateString()
      ].join(','));
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `outlets_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success(t('outletsExported'));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Building size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('outlets')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('outletsDescription')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button variant="outline" className="gap-2 shrink-0 bg-white" onClick={exportCsv}>
              <Download size={16} /> {t('exportCsv')}
            </Button>
            <Button variant="outline" className="gap-2 shrink-0 bg-white" onClick={() => setBulkImportOpen(true)}>
              <Upload size={16} /> {t('bulkImport')}
            </Button>
            <Button asChild className="gap-2 shrink-0 bg-brand-600 hover:bg-brand-700 shadow-sm text-white">
              <Link href="/outlets/new">
                <Plus size={16} /> {t('addOutlet')}
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <Input 
              placeholder={t('searchPlaceholder')} 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ps-10"
            />
          </div>

          <div className="w-[160px]">
            <Select value={cityFilter} onValueChange={(val) => setCityFilter(val || 'all')}>
              <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                <MapPin className="w-4 h-4 text-slate-400 me-1 shrink-0" />
                <SelectValue placeholder={t('allCities')}>
                  {cityFilter === 'all' ? t('allCities') : cityFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {t('allCities')}
                  </div>
                </SelectItem>
                {cities.map(city => (
                  <SelectItem key={city} value={city}>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {city}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[160px]">
            <Select value={stateFilter} onValueChange={(val) => setStateFilter(val || 'all')}>
              <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                <Building className="w-4 h-4 text-slate-400 me-1 shrink-0" />
                <SelectValue placeholder={t('allStates')}>
                  {stateFilter === 'all' ? t('allStates') : stateFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-slate-400" />
                    {t('allStates')}
                  </div>
                </SelectItem>
                {states.map(state => (
                  <SelectItem key={state} value={state}>
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-slate-400" />
                      {state}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[180px]">
            <Select value={`${sortField}-${sortDir}`} onValueChange={(v) => {
              if (!v) return;
              const [f, d] = v.split('-') as [SortField, SortDir];
              setSortField(f); setSortDir(d);
            }}>
              <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                <ArrowUpDown className="w-4 h-4 text-slate-400 me-1 shrink-0" />
                <SelectValue placeholder={t('sortBy')}>
                  {`${sortField}-${sortDir}` === 'createdAt-desc' ? t('newestFirst') :
                   `${sortField}-${sortDir}` === 'createdAt-asc' ? t('oldestFirst') :
                   `${sortField}-${sortDir}` === 'name-asc' ? t('nameAZ') :
                   `${sortField}-${sortDir}` === 'name-desc' ? t('nameZA') :
                   `${sortField}-${sortDir}` === 'active-desc' ? t('activeFirst') :
                   `${sortField}-${sortDir}` === 'active-asc' ? t('inactiveFirst') : t('sortBy')}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt-desc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('newestFirst')}
                  </div>
                </SelectItem>
                <SelectItem value="createdAt-asc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('oldestFirst')}
                  </div>
                </SelectItem>
                <SelectItem value="name-asc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('nameAZ')}
                  </div>
                </SelectItem>
                <SelectItem value="name-desc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('nameZA')}
                  </div>
                </SelectItem>
                <SelectItem value="active-desc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('activeFirst')}
                  </div>
                </SelectItem>
                <SelectItem value="active-asc">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    {t('inactiveFirst')}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('name')}>
                <span className="flex items-center gap-1">{t('name')} <ArrowUpDown size={14} className="text-slate-400" /></span>
              </TableHead>
              <TableHead>{t('code')}</TableHead>
              <TableHead>{t('location')}</TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('active')}>
                <span className="flex items-center gap-1">{t('status')} <ArrowUpDown size={14} className="text-slate-400" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('createdAt')}>
                <span className="flex items-center gap-1">{t('created')} <ArrowUpDown size={14} className="text-slate-400" /></span>
              </TableHead>
              <TableHead className="text-end">{t('actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-48 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    {t('loadingOutlets')}
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredOutlets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center text-slate-500 animate-fade-in">
                  <div className="flex flex-col items-center justify-center h-full">
                    <div className="w-20 h-20 mb-4 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center">
                      <Building size={40} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">No Outlets Found</h3>
                    <p className="text-slate-500 max-w-sm mb-6">There are no outlets matching your current filters. Try adjusting your search criteria.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedOutlets.map((outlet) => (
                <TableRow key={outlet.id} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                  <TableCell className="font-medium text-slate-900 group-hover:text-brand-600 transition-colors">{outlet.name}</TableCell>
                  <TableCell className="font-mono text-xs">{outlet.code}</TableCell>
                  <TableCell>{outlet.city}, {outlet.state}</TableCell>
                  <TableCell>
                    <Badge variant={outlet.active ? "default" : "secondary"} className={outlet.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200"}>
                      {outlet.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(outlet.createdAt!).toLocaleDateString()}</TableCell>
                  <TableCell className="text-end">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => setQrOutlet(outlet as Outlet)} className="text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors" title={t('showRegistrationQr')}>
                        <QrCode size={18} />
                      </Button>
                      <Button variant="ghost" size="icon" asChild className="hover:text-brand-600 hover:bg-brand-50 transition-colors">
                        <Link href={`/outlets/${outlet.id}`}>
                          <MoreHorizontal size={18} />
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination Controls */}
        {!isLoading && totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-200 bg-white">
            <p className="text-sm text-slate-500">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredOutlets.length)} of {filteredOutlets.length} outlets
            </p>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "ghost"}
                    size="sm"
                    className={`w-8 h-8 p-0 ${currentPage === page ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                ))}
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Import Dialog */}
      <Dialog open={bulkImportOpen} onOpenChange={setBulkImportOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl p-0 overflow-hidden border-0 shadow-2xl">
          <div className="bg-slate-50 border-b border-slate-100 p-6">
            <DialogTitle className="flex items-center gap-2.5 text-slate-900 text-lg font-extrabold">
              <FileSpreadsheet className="text-brand-500 w-5 h-5" /> {t('bulkImportOutlets')}
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500 mt-1">
              Upload a CSV file to create multiple outlets at once.
            </DialogDescription>
          </div>
          <div className="p-6 space-y-5">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
              <p className="font-bold mb-1">{t('instructions')}</p>
              <ol className="list-decimal list-inside space-y-1 text-blue-700 text-xs">
                <li>{t('instructions1')}</li>
                <li>{t('instructions2')}</li>
                <li>{t('instructions3')}</li>
              </ol>
            </div>
            <Button variant="outline" className="w-full gap-2" onClick={downloadTemplate}>
              <Download size={16} /> {t('downloadCsvTemplate')}
            </Button>
            <div className="relative">
              <input 
                type="file" 
                ref={csvInputRef}
                accept=".csv" 
                className="hidden" 
                onChange={handleCsvUpload} 
              />
              <Button 
                className="w-full gap-2 bg-brand-600 hover:bg-brand-700" 
                onClick={() => csvInputRef.current?.click()}
                disabled={isImporting}
              >
                {isImporting ? (
                  <><span className="animate-spin">⏳</span> {t('importing')}</>
                ) : (
                  <><Upload size={16} /> {t('uploadCsvFile')}</>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Outlet QR Dialog */}
      <Dialog open={!!qrOutlet} onOpenChange={(open) => !open && setQrOutlet(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-0 overflow-hidden border-0 shadow-2xl">
          <div className="bg-purple-50 border-b border-purple-100 p-6">
            <DialogTitle className="flex items-center gap-2.5 text-purple-900 text-lg font-extrabold">
              <QrCode className="text-purple-600 w-5 h-5" /> {t('vendorRegistrationQr')}
            </DialogTitle>
            <DialogDescription className="text-sm text-purple-700/80 mt-1 font-medium">
              {t('printQrCode', { outletName: qrOutlet?.name || '' })}
            </DialogDescription>
          </div>
          <div className="p-8 text-center bg-white space-y-6">
            {qrOutlet && (
              <div className="bg-white p-6 border border-slate-200 shadow-sm rounded-2xl inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/external-register/${qrOutlet.id}` : '')}`} 
                  alt="Registration QR"
                  className="w-48 h-48 mx-auto"
                />
              </div>
            )}
            <p className="text-sm text-slate-500 font-medium max-w-sm mx-auto">
              {t('vendorQrDescription')}
            </p>
            <Button variant="outline" className="w-full gap-2 border-slate-200" onClick={downloadQr}>
              <Download size={16} /> {t('downloadHighResQr')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
