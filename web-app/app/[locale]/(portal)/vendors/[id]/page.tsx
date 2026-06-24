'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useParams } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  ArrowLeft, Building2, Phone, Mail, MapPin, FileText, Users, Briefcase,
  Upload, Trash2, Download, Shield, Calendar, ReceiptText, ChevronRight
} from 'lucide-react';
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { uploadVendorDocumentAction, deleteVendorDocumentAction, toggleVendorActiveAction } from '@/actions/vendors';

export default function VendorDetailPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const params = useParams();
  const vendorId = params.id as string;
  const queryClient = useQueryClient();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'technicians' | 'amc' | 'jobs'>('overview');

  const { data: vendor, isLoading } = useQuery<any>({
    queryKey: ['vendor', vendorId],
    queryFn: () => api.get(`/vendors/${vendorId}`),
  });

  const canEdit = user && (
    ['admin', 'sub_admin'].includes(user.role) ||
    (user.role === 'outlet' && vendor?.outletId === user.outletId && !vendor?.isGlobal)
  );

  const toggleMutation = useMutation({
    mutationFn: () => toggleVendorActiveAction(vendorId),
    onSuccess: (res: any) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
        toast.success('Vendor status updated');
      } else {
        toast.error(res.error);
      }
    },
  });

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploading(true);
    const formData = new FormData(e.currentTarget);
    const res = await uploadVendorDocumentAction(vendorId, formData);
    if (res.success) {
      toast.success('Document uploaded');
      queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
      setIsUploadOpen(false);
    } else {
      toast.error(res.error || 'Upload failed');
    }
    setUploading(false);
  };

  const handleDeleteDoc = async (docId: string) => {
    const res = await deleteVendorDocumentAction(docId);
    if (res.success) {
      toast.success('Document deleted');
      queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
    } else {
      toast.error(res.error || 'Delete failed');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="text-center py-20 flex flex-col items-center">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
          <Building2 className="w-10 h-10 text-slate-400" />
        </div>
        <p className="text-slate-500 text-lg font-medium">Vendor not found</p>
        <Link href="/vendors"><Button className="mt-6 rounded-xl">Back to Vendors</Button></Link>
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: 'Overview', icon: Building2 },
    { key: 'documents', label: 'Documents', count: vendor.documents?.length || 0, icon: FileText },
    { key: 'technicians', label: 'Technicians', count: vendor.users?.length || 0, icon: Users },
    { key: 'amc', label: 'AMC Contracts', count: vendor.amcContracts?.length || 0, icon: ReceiptText },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto pb-12 animate-fade-in relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mb-10">
        <Link href="/vendors">
          <Button variant="outline" size="icon" className="rounded-lg h-10 w-10 border-slate-200 shadow-sm shrink-0 bg-white hover:bg-slate-50 transition-all hover:-translate-x-1">
            <ArrowLeft size={18} className="text-slate-600" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="text-4xl font-bold font-heading tracking-tight text-slate-900 truncate">{vendor.name}</h1>
            {vendor.isGlobal && (
              <Badge variant="outline" className="px-2 py-0.5 rounded-md text-xs bg-indigo-50 text-indigo-700 border-indigo-200">Global</Badge>
            )}
            <Badge variant="outline" className={`px-3 py-1 rounded-md text-sm font-semibold border ${vendor.active
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {vendor.active ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          {vendor.contactPerson && (
            <p className="text-slate-500 mt-2 text-lg">{vendor.contactPerson}</p>
          )}
        </div>
        {canEdit && (
          <Button
            onClick={() => toggleMutation.mutate()}
            className={`h-10 px-5 rounded-lg font-medium shadow-sm transition-all ${vendor.active ? 'bg-white text-red-600 border border-red-200 hover:bg-red-50 hover:border-red-300' : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-sm'}`}
          >
            {vendor.active ? 'Deactivate Vendor' : 'Activate Vendor'}
          </Button>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-10">
        {[
          { label: 'Technicians', value: vendor._count?.users || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50/80', border: 'border-blue-100/50' },
          { label: 'AMC Contracts', value: vendor._count?.amcContracts || 0, icon: ReceiptText, color: 'text-emerald-600', bg: 'bg-emerald-50/80', border: 'border-emerald-100/50' },
          { label: 'Jobs Done', value: vendor._count?.jobs || 0, icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-50/80', border: 'border-purple-100/50' },
          { label: 'Documents', value: vendor._count?.documents || 0, icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50/80', border: 'border-amber-100/50' },
        ].map((stat) => (
          <div key={stat.label} className={`relative overflow-hidden border ${stat.border} rounded-lg bg-white shadow-sm hover:shadow-md transition-all`}>
            <div className="p-6 flex items-center gap-4 relative z-10">
              <div className={`p-3 rounded-md ${stat.bg} ${stat.color} shadow-sm border border-white/50`}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-3xl font-bold font-heading tracking-tight text-slate-900">{stat.value}</p>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modern Tabs */}
      <div className="flex gap-2 mb-8 bg-slate-50 p-1.5 rounded-lg overflow-x-auto border border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2.5 px-6 py-3 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-white text-brand-700 shadow-sm border border-slate-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
            }`}
          >
            <tab.icon size={16} className={activeTab === tab.key ? 'text-brand-600' : 'text-slate-400'} />
            {tab.label}
            {'count' in tab && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${activeTab === tab.key ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-500'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content Area */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-lg p-2 min-h-[400px]">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
            <Card className="border-slate-200 shadow-sm rounded-lg bg-white">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <div className="p-1.5 bg-brand-50 rounded-lg text-brand-600"><Building2 size={16} /></div>
                  Company Information
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {[
                    { label: 'Company Name', value: vendor.name, icon: Building2 },
                    { label: 'Contact Person', value: vendor.contactPerson, icon: Users },
                    { label: 'Phone', value: vendor.phone, icon: Phone },
                    { label: 'Email', value: vendor.email, icon: Mail },
                    { label: 'Address', value: vendor.address, icon: MapPin },
                    { label: 'GST Number', value: vendor.gstNumber, icon: Shield },
                  ].map((field) => (
                    <div key={field.label} className="flex items-start gap-4">
                      <div className="p-2.5 bg-slate-50 rounded-md text-slate-400 shrink-0 border border-slate-100 mt-0.5">
                        <field.icon size={16} />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{field.label}</p>
                        {field.label === 'GST Number' && field.value ? (
                          <p className="text-sm font-mono font-semibold text-slate-800 mt-1 bg-slate-100 px-2 py-1 rounded-md inline-block">{field.value}</p>
                        ) : (
                          <p className="text-sm font-medium text-slate-800 mt-1 leading-relaxed">{field.value || '—'}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                  <span>Created {format(new Date(vendor.createdAt), 'MMM d, yyyy')}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span>Updated {format(new Date(vendor.updatedAt), 'MMM d, yyyy')}</span>
                </div>
              </CardContent>
            </Card>

            {canEdit && (
              <div className="space-y-6">
                <Card className="border-slate-200 shadow-sm rounded-lg bg-white overflow-hidden relative">
                  <CardContent className="p-8">
                    <h3 className="font-bold text-lg text-slate-800 mb-2">Need to update details?</h3>
                    <p className="text-slate-500 text-sm mb-6">Administrators can update vendor information from the settings or contact support for major changes.</p>
                    <Button variant="outline" className="rounded-md font-semibold w-full">Edit Vendor Details</Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="p-4 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-6 rounded-lg border border-slate-200 shadow-sm">
              <div>
                <h3 className="text-lg font-bold text-slate-800 font-heading">Vendor Documents</h3>
                <p className="text-slate-500 text-sm mt-1">Manage licenses, contracts, and registration files.</p>
              </div>
              {canEdit && (
                <Button className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-sm hover:shadow-md rounded-md h-10 px-5 transition-all" onClick={() => setIsUploadOpen(true)}>
                  <Upload size={16} /> Upload Document
                </Button>
              )}
            </div>

            {vendor.documents?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vendor.documents.map((doc: any) => (
                  <div key={doc.id} className="bg-white border border-slate-200 rounded-lg p-5 hover:shadow-md hover:border-brand-200 transition-all group">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-slate-50 border border-slate-100 text-brand-600 rounded-md transition-transform">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate" title={doc.fileName}>{doc.fileName}</p>
                        <p className="text-xs font-medium text-slate-500 mt-1">{doc.docType}</p>
                        <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">{format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100">
                      <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="flex-1">
                        <Button variant="outline" className="w-full rounded-md text-xs font-semibold h-9 bg-slate-50 hover:bg-slate-100">
                          <Download size={14} className="mr-2" /> Download
                        </Button>
                      </a>
                      {canEdit && (
                        <Button
                          variant="outline"
                          className="rounded-md h-9 w-9 p-0 text-red-600 border-red-100 hover:bg-red-50 hover:border-red-200 shrink-0"
                          onClick={() => handleDeleteDoc(doc.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 rounded-md flex items-center justify-center mb-4 shadow-sm">
                  <FileText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No documents yet</p>
                <p className="text-sm text-slate-500 mt-1">Upload necessary compliance documents.</p>
              </div>
            )}

            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
              <DialogContent className="sm:max-w-md rounded-lg">
                <DialogHeader>
                  <DialogTitle className="text-xl font-heading">Upload Document</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpload} className="space-y-5 mt-4">
                  <div className="space-y-2.5">
                    <Label className="text-slate-600 font-bold text-xs uppercase tracking-wider">Document Type</Label>
                    <Select name="docType" defaultValue="Other">
                      <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Registration">Registration</SelectItem>
                        <SelectItem value="License">License</SelectItem>
                        <SelectItem value="Insurance">Insurance</SelectItem>
                        <SelectItem value="Contract">Contract</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2.5">
                    <Label className="text-slate-600 font-bold text-xs uppercase tracking-wider">File</Label>
                    <Input type="file" name="file" required accept="image/*,application/pdf,.doc,.docx" className="h-11 rounded-xl file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer" />
                  </div>
                  <div className="flex justify-end gap-3 mt-8">
                    <Button type="button" variant="outline" className="rounded-xl h-11 px-5" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
                    <Button type="submit" className="bg-brand-600 rounded-xl h-11 px-6 shadow-lg shadow-brand-500/20" disabled={uploading}>
                      {uploading ? 'Uploading...' : 'Upload File'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {activeTab === 'technicians' && (
          <div className="p-4 space-y-6">
            <h3 className="text-lg font-bold font-heading text-slate-800 ml-2">Linked Technicians</h3>
            {vendor.users?.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {vendor.users.map((tech: any) => (
                  <div key={tech.id} className="bg-white border border-slate-200 rounded-lg p-5 hover:shadow-md transition-all flex items-center gap-4 group">
                    <div className="w-12 h-12 rounded-md bg-slate-50 flex items-center justify-center text-brand-700 font-bold text-lg border border-slate-100 shadow-sm transition-transform">
                      {tech.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-700 transition-colors">{tech.name}</p>
                      <p className="text-xs font-medium text-slate-500 truncate mt-0.5">{tech.phone || tech.email}</p>
                    </div>
                    <Badge variant="outline" className={tech.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}>
                      {tech.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 rounded-md flex items-center justify-center mb-4 shadow-sm">
                  <Users className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No technicians</p>
                <p className="text-sm text-slate-500 mt-1">This vendor has no registered technicians yet.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'amc' && (
          <div className="p-4 space-y-6">
            <h3 className="text-lg font-bold font-heading text-slate-800 ml-2">AMC Contracts</h3>
            {vendor.amcContracts?.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {vendor.amcContracts.map((amc: any) => {
                  const progress = Math.min(100, Math.round((amc.usedServices / amc.totalServices) * 100));
                  return (
                    <Link href={`/amc/${amc.id}`} key={amc.id} className="group">
                      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hover:shadow-md transition-all duration-300">
                        <div className={`h-1 w-full ${
                          amc.status === 'Active' ? 'bg-gradient-to-r from-emerald-400 to-emerald-300' :
                          amc.status === 'Expired' ? 'bg-red-400' :
                          amc.status === 'Suspended' ? 'bg-amber-400' : 'bg-slate-300'
                        }`} />
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p className="font-mono text-[10px] font-bold text-slate-400 tracking-wider bg-slate-50 px-1.5 py-0.5 rounded inline-block">{amc.contractNumber}</p>
                              <h4 className="text-base font-bold font-heading text-slate-900 mt-1.5 group-hover:text-brand-600 transition-colors">{amc.contractName || amc.outlet?.name}</h4>
                            </div>
                            <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                              amc.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              amc.status === 'Expired' ? 'bg-red-50 text-red-700 border-red-200' :
                              amc.status === 'Suspended' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                              'bg-slate-100 text-slate-600'
                            }`}>{amc.status}</Badge>
                          </div>
                          
                          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 mb-5 bg-slate-50 p-2.5 rounded-md border border-slate-100">
                            <Calendar size={14} className="text-slate-400" />
                            {format(new Date(amc.startDate), 'MMM d, yyyy')} — {format(new Date(amc.endDate), 'MMM d, yyyy')}
                          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                              <span className="text-slate-400">Utilization</span>
                              <span className="text-slate-700">{amc.usedServices} <span className="text-slate-400 font-medium lowercase">of</span> {amc.totalServices}</span>
                            </div>
                            <div className="relative h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div className="absolute top-0 left-0 h-full bg-brand-500 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 rounded-md flex items-center justify-center mb-4 shadow-sm">
                  <ReceiptText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No AMC contracts</p>
                <p className="text-sm text-slate-500 mt-1">This vendor has no associated AMC contracts.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
