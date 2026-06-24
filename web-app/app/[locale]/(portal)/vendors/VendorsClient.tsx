"use client";

import { useState } from "react";
import { Link } from "@/i18n/routing";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Building2, Phone, Mail, MapPin, Shield, Users, FileText, Briefcase, ExternalLink, User, QrCode, Copy, Check, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

export function VendorsClient({ vendors, user }: { vendors: any[], user: any }) {
  const [selectedVendor, setSelectedVendor] = useState<any | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerateToken = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/vendors/${selectedVendor.id}/token`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setSelectedVendor({ ...selectedVendor, portalToken: data.data.token });
        toast.success("Magic link generated!");
      } else {
        toast.error(data.error?.message || "Failed to generate link");
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const portalUrl = selectedVendor?.portalToken 
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/v/${selectedVendor.portalToken}`
    : '';

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Vendor Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Phone / Email</TableHead>
              <TableHead>Stats</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16 text-slate-500">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Building2 className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-xl font-bold font-heading text-slate-700">No vendors found</p>
                    <p className="text-sm mt-1 max-w-sm">Add external vendor organizations to start linking technicians and AMC contracts.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              vendors.map((vendor) => (
                <TableRow 
                  key={vendor.id} 
                  className="cursor-pointer group hover:bg-slate-50/50 transition-colors"
                  onClick={() => setSelectedVendor(vendor)}
                >
                  <TableCell className="pl-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-slate-50 rounded-lg text-slate-500 border border-slate-200 group-hover:border-brand-200 group-hover:text-brand-600 transition-all">
                        <Building2 size={20} />
                      </div>
                      <span className="font-bold text-base text-slate-900 group-hover:text-brand-700 transition-colors">{vendor.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-700 font-medium py-4">
                    {vendor.contactPerson || '-'}
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex flex-col gap-1.5 text-xs text-slate-600">
                      {vendor.phone && <span className="flex items-center gap-2"><Phone size={13} className="text-slate-400"/> {vendor.phone}</span>}
                      {vendor.email && <span className="flex items-center gap-2"><Mail size={13} className="text-slate-400"/> {vendor.email}</span>}
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
                      <span title="Technicians" className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"><Users size={12} className="text-brand-500" /> {vendor._count.users}</span>
                      <span title="AMCs" className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"><FileText size={12} className="text-brand-500" /> {vendor._count.amcContracts}</span>
                      <span title="Jobs" className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"><Briefcase size={12} className="text-brand-500" /> {vendor._count.jobs}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Badge variant="outline" className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-bold border ${vendor.active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {vendor.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedVendor} onOpenChange={(open) => !open && setSelectedVendor(null)}>
        <DialogContent className="sm:max-w-[650px] p-0 overflow-hidden flex flex-col max-h-[90vh] bg-white border-slate-200 rounded-xl shadow-lg">
          {selectedVendor && (
            <>
              {/* Header */}
              <div className="relative p-5 sm:p-6 bg-slate-50 border-b border-slate-200 overflow-hidden shrink-0">
                <DialogHeader className="relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-14 h-14 bg-white rounded-lg flex items-center justify-center border border-slate-200 shadow-sm">
                      <Building2 className="w-7 h-7 text-brand-600" />
                    </div>
                    <Badge variant="outline" className={`px-3 py-1 rounded-md text-xs font-bold border ${selectedVendor.active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {selectedVendor.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <DialogTitle className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
                    {selectedVendor.name}
                  </DialogTitle>
                  <DialogDescription className="text-sm text-slate-500 mt-1 flex items-center gap-2 font-medium">
                    <User size={16} className="text-slate-400" /> {selectedVendor.contactPerson || 'No contact specified'}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedVendor.phone && (
                    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-start gap-3">
                      <Phone size={18} className="text-brand-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phone</p>
                        <p className="text-sm font-semibold text-slate-900">{selectedVendor.phone}</p>
                      </div>
                    </div>
                  )}
                  {selectedVendor.email && (
                    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-start gap-3">
                      <Mail size={18} className="text-brand-500 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Email</p>
                        <p className="text-sm font-semibold text-slate-900 truncate">{selectedVendor.email}</p>
                      </div>
                    </div>
                  )}
                  {selectedVendor.gstNumber && (
                    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-start gap-3">
                      <Shield size={18} className="text-brand-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">GST Number</p>
                        <p className="text-sm font-mono font-semibold text-slate-900 bg-slate-50 px-2 py-1 rounded border border-slate-200/60 inline-block">{selectedVendor.gstNumber}</p>
                      </div>
                    </div>
                  )}
                  {selectedVendor.address && (
                    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-start gap-3">
                      <MapPin size={18} className="text-brand-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Address</p>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed">{selectedVendor.address}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-100">
                  <div className="text-center">
                    <p className="text-2xl font-bold font-heading text-slate-900">{selectedVendor._count.users}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 flex items-center justify-center gap-1.5"><Users size={12}/> Techs</p>
                  </div>
                  <div className="text-center border-x border-slate-100">
                    <p className="text-2xl font-bold font-heading text-slate-900">{selectedVendor._count.amcContracts}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 flex items-center justify-center gap-1.5"><FileText size={12}/> AMCs</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold font-heading text-slate-900">{selectedVendor._count.jobs}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 flex items-center justify-center gap-1.5"><Briefcase size={12}/> Jobs</p>
                  </div>
                </div>

                {/* Share Access Section */}
                <div className="pt-5 border-t border-slate-100">
                  {!showQR ? (
                    <Button variant="outline" className="w-full h-10 gap-2 border-brand-200 text-brand-700 hover:bg-brand-50" onClick={() => setShowQR(true)}>
                      <QrCode size={16} /> Share Portal Access
                    </Button>
                  ) : (
                    <div className="bg-brand-50/50 p-5 rounded-xl border border-brand-100 flex flex-col items-center text-center animate-in fade-in slide-in-from-top-2">
                      <h4 className="text-sm font-bold text-slate-900 mb-4">Vendor Portal Magic Link</h4>
                      
                      {selectedVendor.portalToken ? (
                        <>
                          <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 mb-4">
                            <QRCodeSVG value={portalUrl} size={140} level="H" includeMargin={false} />
                          </div>
                          
                          <div className="w-full flex items-center gap-2 mb-4">
                            <code className="flex-1 bg-white border border-slate-200 rounded-md px-3 py-2 text-[11px] text-slate-600 truncate text-left">
                              {portalUrl}
                            </code>
                            <Button size="icon" variant="outline" className="shrink-0 h-9 w-9" onClick={() => {
                              navigator.clipboard.writeText(portalUrl);
                              setCopied(true);
                              setTimeout(() => setCopied(false), 2000);
                              toast.success("Link copied!");
                            }}>
                              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} className="text-slate-600" />}
                            </Button>
                          </div>
                          
                          <Button variant="ghost" className="text-xs text-slate-500 hover:text-brand-600 h-auto py-1" onClick={handleGenerateToken} disabled={isGenerating}>
                            {isGenerating ? <Loader2 size={12} className="animate-spin mr-1" /> : null}
                            Revoke & Generate New Link
                          </Button>
                        </>
                      ) : (
                        <div className="py-4">
                          <p className="text-xs text-slate-500 mb-4">No access link has been generated for this vendor yet.</p>
                          <Button onClick={handleGenerateToken} disabled={isGenerating} className="gap-2 bg-brand-600 hover:bg-brand-700 text-white">
                            {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />}
                            Generate Magic Link
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 border-t border-slate-100 flex gap-4 bg-white shrink-0">
                <Link href={`/vendors/${selectedVendor.id}`} className="flex-1">
                  <Button className="w-full h-10 gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium shadow-sm transition-all" variant="default">
                    Manage Vendor <ExternalLink size={16} />
                  </Button>
                </Link>
                <Button variant="outline" className="h-10 px-8 rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all" onClick={() => {
                  setSelectedVendor(null);
                  setShowQR(false);
                }}>
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
