'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Receipt, Upload, DollarSign, FileText, TrendingDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { optOutAndPayAction, chargeFromAmcAction } from '@/actions/jobs';
import { uploadInvoiceAction } from '@/actions/billing';
import { toast } from 'sonner';
import { Link } from '@/i18n/routing';

export function BillingPanel({ job, currentUserRole }: { job: any; currentUserRole: string }) {
  const [isOptOutOpen, setIsOptOutOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!job.isExternal) return null;

  const handleOptOut = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      const res = await optOutAndPayAction(job.id, formData);
      if (res.success) {
        toast.success('Successfully opted out of AMC and recorded payment.');
        setIsOptOutOpen(false);
      } else {
        toast.error(res.error || 'Failed to process payment');
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append('type', formData.get('invoiceType') as string || 'Other');
    if (job.vendorId) {
      formData.append('vendorId', job.vendorId);
    }
    if (job.amcContractId) {
      formData.append('amcContractId', job.amcContractId);
    }

    try {
      const res = await uploadInvoiceAction(job.id, formData);
      if (res.success) {
        toast.success('File uploaded successfully.');
        setIsUploadOpen(false);
      } else {
        toast.error(res.error || 'Failed to upload file');
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const invoiceTotal = job.invoices?.reduce((sum: number, inv: any) => sum + (inv.amount || 0), 0) || 0;

  const isGlobalAmc = job.amcContract?.isGlobal;
  const canManageAmc = currentUserRole === 'outlet' || (['admin', 'sub_admin', 'operations'].includes(currentUserRole) && isGlobalAmc);

  return (
    <Card className="border border-slate-300 shadow-sm rounded-lg bg-white overflow-hidden">
      <CardHeader className="bg-slate-50 border-b border-slate-200 pb-4 px-6 pt-5 flex flex-row items-center justify-between">
        <CardTitle className="text-[13px] font-semibold font-heading text-slate-800 flex items-center gap-2 uppercase tracking-wider">
          <Receipt size={16} className="text-slate-500" /> Billing & AMC
        </CardTitle>
        {job.isAmcOptOut && (
          <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 rounded-sm px-2 text-[10px] uppercase tracking-wider">AMC Opt-Out</Badge>
        )}
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* AMC Status */}
        {job.amcContract ? (
          <div className="p-5 bg-white rounded-md border border-slate-300 hover:border-slate-400 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Covered by AMC</p>
                <Link href={`/amc/${job.amcContract.id}`} className="font-semibold text-emerald-700 hover:underline text-base">
                  {job.amcContract.contractName || job.amcContract.vendor?.name || job.amcContract.contractNumber}
                </Link>
                <p className="text-[13px] text-slate-600 mt-1.5 font-medium">
                  Services Used: <span className="font-semibold text-slate-900">{job.amcContract.usedServices}</span> / {job.amcContract.totalServices}
                  <span className="ml-2 text-slate-400">({job.amcContract.totalServices - job.amcContract.usedServices} remaining)</span>
                </p>
                {job.amcContract.contractNumber && (
                  <p className="font-mono text-[11px] text-slate-500 mt-2">{job.amcContract.contractNumber}</p>
                )}
              </div>

              {canManageAmc && !job.payment && (
                <Dialog open={isOptOutOpen} onOpenChange={setIsOptOutOpen}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white text-orange-600 border-orange-200 hover:bg-orange-50 hover:text-orange-700 font-semibold"
                    onClick={() => setIsOptOutOpen(true)}
                  >
                    Opt-Out & Pay
                  </Button>
                  <DialogContent className="max-w-md p-0 overflow-hidden bg-white shadow-xl sm:rounded-lg">
                    <div className="bg-white px-6 py-5 border-b border-slate-200 flex items-start gap-4">
                      <div className="p-2.5 bg-slate-100 rounded-md text-slate-700 shrink-0 border border-slate-200">
                        <DollarSign size={20} />
                      </div>
                      <div>
                        <DialogTitle className="text-lg font-semibold text-slate-900 font-heading">Opt-Out of AMC & Pay</DialogTitle>
                        <p className="text-slate-500 text-[13px] mt-1 font-medium">Opt-out of AMC and record direct payment</p>
                      </div>
                    </div>

                    <form onSubmit={handleOptOut} className="px-6 py-5 flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Amount *</Label>
                          <div className="relative">
                            <DollarSign size={14} className="absolute left-3 top-2.5 text-slate-400" />
                            <Input type="number" step="0.01" name="amount" required defaultValue={invoiceTotal > 0 ? invoiceTotal : undefined} placeholder="0.00" className="pl-8 h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 font-mono shadow-sm" />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Method *</Label>
                          <Select name="paymentMethod" required defaultValue="Cash">
                            <SelectTrigger className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Cash">Cash</SelectItem>
                              <SelectItem value="Card">Card</SelectItem>
                              <SelectItem value="UPI">UPI</SelectItem>
                              <SelectItem value="BankTransfer">Bank Transfer</SelectItem>
                              <SelectItem value="Cheque">Cheque</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Paid By</Label>
                          <Input name="paidBy" placeholder="Name of payer" className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Date</Label>
                          <Input type="date" name="paymentDate" className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Reference Number</Label>
                        <Input name="referenceNumber" placeholder="Transaction ID, Receipt No." className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 font-mono shadow-sm" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Proof</Label>
                        <div className="border border-dashed border-slate-300 rounded-md p-3 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center gap-3 relative group shadow-sm">
                          <Input
                            type="file"
                            name="paymentProof"
                            accept="image/*,application/pdf"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <div className="p-2 bg-white rounded border border-slate-200 text-slate-400 group-hover:text-slate-700 transition-colors">
                            <Upload size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-700">Click to upload document</p>
                            <p className="text-[11px] text-slate-500 font-medium">PDF, JPG, PNG (Max 5MB)</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Remarks</Label>
                        <Textarea name="remarks" placeholder="Any additional notes..." rows={2} className="resize-none text-sm rounded-md border-slate-300 focus:border-slate-500 min-h-[60px] shadow-sm" />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-slate-100">
                        <Button type="button" variant="ghost" onClick={() => setIsOptOutOpen(false)} className="text-slate-600 hover:bg-slate-100 h-9 px-4 text-[13px] font-semibold">Cancel</Button>
                        <Button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white h-9 px-6 text-[13px] font-semibold" disabled={loading}>
                          {loading ? 'Processing...' : 'Confirm Payment'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        ) : job.isAmcOptOut && job.payment ? (
          <div className="p-5 bg-white rounded-md border border-slate-300 flex flex-col gap-3">
            <p className="text-[11px] font-semibold text-orange-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2"><DollarSign size={14} /> Paid Direct (Opt-Out)</p>
            <div className="grid grid-cols-2 gap-4 mt-1">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Amount</p>
                <p className="font-bold text-slate-900">₹{job.payment.amount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Method</p>
                <p className="font-bold text-slate-900">{job.payment.paymentMethod}</p>
              </div>
              {job.payment.paidBy && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Paid By</p>
                  <p className="font-bold text-slate-900">{job.payment.paidBy}</p>
                </div>
              )}
              {job.payment.referenceNumber && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Reference</p>
                  <p className="font-bold text-slate-900 text-[13px] font-mono">{job.payment.referenceNumber}</p>
                </div>
              )}
              {job.payment.remarks && (
                <div className="col-span-2">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Remarks</p>
                  <p className="text-[13px] text-slate-800 bg-slate-50 p-3 rounded-md border border-slate-200">{job.payment.remarks}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-md">
            {/* Payment Section for External Jobs without AMC */}
            {job.isExternal && job.state === 'Completed' && !job.payment ? (
              <div className="text-start">
                <p className="text-[11px] font-semibold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <DollarSign size={14} className="text-slate-500" /> Record Direct Payment
                </p>
                <p className="text-[13px] text-slate-600 mb-4 font-medium">
                  This service is completed without an active AMC contract.
                </p>
                {invoiceTotal > 0 && (
                  <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-md text-emerald-800 text-sm flex items-center justify-between shadow-sm">
                    <span className="font-medium">Total Billed Amount:</span>
                    <span className="font-bold font-mono text-base">₹{invoiceTotal.toFixed(2)}</span>
                  </div>
                )}
                <Dialog open={isOptOutOpen} onOpenChange={setIsOptOutOpen}>
                  <Button
                    size="sm"
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold h-9 rounded-md"
                    onClick={() => setIsOptOutOpen(true)}
                  >
                    <DollarSign size={14} className="mr-1.5" /> Record Payment
                  </Button>
                  <DialogContent className="max-w-md p-0 overflow-hidden bg-white shadow-xl sm:rounded-lg">
                    <div className="bg-white px-6 py-5 border-b border-slate-200 flex items-start gap-4">
                      <div className="p-2.5 bg-slate-100 rounded-md text-slate-700 shrink-0 border border-slate-200">
                        <DollarSign size={20} />
                      </div>
                      <div>
                        <DialogTitle className="text-lg font-semibold text-slate-900 font-heading">Record Payment</DialogTitle>
                        <p className="text-slate-500 text-[13px] mt-1 font-medium">Record direct payment for completed service</p>
                      </div>
                    </div>

                    <form onSubmit={handleOptOut} className="px-6 py-5 flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Amount *</Label>
                          <div className="relative">
                            <DollarSign size={14} className="absolute left-3 top-2.5 text-slate-400" />
                            <Input type="number" step="0.01" name="amount" required defaultValue={invoiceTotal > 0 ? invoiceTotal : undefined} placeholder="0.00" className="pl-8 h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 font-mono shadow-sm" />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Method *</Label>
                          <Select name="paymentMethod" required defaultValue="Cash">
                            <SelectTrigger className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Cash">Cash</SelectItem>
                              <SelectItem value="Card">Card</SelectItem>
                              <SelectItem value="UPI">UPI</SelectItem>
                              <SelectItem value="BankTransfer">Bank Transfer</SelectItem>
                              <SelectItem value="Cheque">Cheque</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Paid By</Label>
                          <Input name="paidBy" placeholder="Name of payer" className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Date</Label>
                          <Input type="date" name="paymentDate" className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 shadow-sm" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Reference Number</Label>
                        <Input name="referenceNumber" placeholder="Transaction ID, Receipt No." className="h-9 text-sm rounded-md border-slate-300 focus:border-slate-500 font-mono shadow-sm" />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Payment Proof</Label>
                        <div className="border border-dashed border-slate-300 rounded-md p-3 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center gap-3 relative group shadow-sm">
                          <Input
                            type="file"
                            name="paymentProof"
                            accept="image/*,application/pdf"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <div className="p-2 bg-white rounded border border-slate-200 text-slate-400 group-hover:text-slate-700 transition-colors">
                            <Upload size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-700">Click to upload document</p>
                            <p className="text-[11px] text-slate-500 font-medium">PDF, JPG, PNG (Max 5MB)</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Remarks</Label>
                        <Textarea name="remarks" placeholder="Any additional notes..." rows={2} className="resize-none text-sm rounded-md border-slate-300 focus:border-slate-500 min-h-[60px] shadow-sm" />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-slate-100">
                        <Button type="button" variant="ghost" onClick={() => setIsOptOutOpen(false)} className="text-slate-600 hover:bg-slate-100 h-9 px-4 text-[13px] font-semibold">Cancel</Button>
                        <Button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white h-9 px-6 text-[13px] font-semibold" disabled={loading}>
                          {loading ? 'Processing...' : 'Confirm Payment'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            ) : job.isExternal && job.payment ? (
              <div className="text-start p-5 bg-white border border-slate-300 rounded-md">
                <p className="text-[11px] font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-3 border-b border-slate-100 pb-2">
                  <DollarSign size={14} className="text-slate-500" /> Payment Recorded
                </p>
                <div className="grid grid-cols-2 gap-4 mt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Amount</p>
                    <p className="font-bold text-slate-900">₹{job.payment.amount.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Method</p>
                    <p className="font-bold text-slate-900">{job.payment.paymentMethod}</p>
                  </div>
                  {job.payment.paidBy && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Paid By</p>
                      <p className="font-bold text-slate-900">{job.payment.paidBy}</p>
                    </div>
                  )}
                  {job.payment.referenceNumber && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Reference</p>
                      <p className="font-bold text-slate-900 text-[13px] font-mono">{job.payment.referenceNumber}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-[13px] text-slate-500 font-semibold">No AMC Contract Linked</p>
              </div>
            )}

            {/* AMC Charge Prompt for vendor jobs without AMC */}
            {(() => {
              const manageableAmcContracts = job.availableAmcContracts?.filter((c: any) => 
                currentUserRole === 'outlet' || (['admin', 'sub_admin', 'operations'].includes(currentUserRole) && c.isGlobal)
              ) || [];

              return job.vendorId && job.state === 'Completed' && !job.isAmcOptOut && manageableAmcContracts.length > 0 && !job.payment ? (
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <AmcChargePrompt jobId={job.id} contracts={manageableAmcContracts} />
                </div>
              ) : null;
            })()}
          </div>
        )}

        {/* AMC Consumption for this job */}
        {job.amcConsumptions && job.amcConsumptions.length > 0 && (
          <div className="p-4 bg-slate-50 rounded-md border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-3 border-b border-slate-200 pb-2">
              <TrendingDown size={14} className="text-slate-500" /> Service Deduction
            </p>
            {job.amcConsumptions.map((c: any) => (
              <div key={c.id} className="flex justify-between items-center text-sm py-1">
                <span className="text-slate-700 font-medium">{c.remarks || 'Service deducted'}</span>
                <Badge variant="outline" className="bg-slate-100 text-slate-800 border-slate-300 text-[10px] uppercase tracking-wider px-2 font-bold shadow-sm">-{c.servicesUsed}</Badge>
              </div>
            ))}
          </div>
        )}

        {/* Invoices */}
        <div className="pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <FileText size={14} className="text-slate-400" /> Invoices & Bills
            </h4>

            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[11px] uppercase tracking-wider font-semibold border-slate-300 text-slate-700 hover:bg-slate-50 rounded-md"
                onClick={() => setIsUploadOpen(true)}
              >
                <Upload size={14} /> Upload
              </Button>
              <DialogContent className="max-w-md p-0 overflow-hidden bg-white shadow-xl sm:rounded-lg">
                <div className="bg-white px-6 py-5 border-b border-slate-200 flex items-start gap-4">
                  <div className="p-2.5 bg-slate-100 rounded-md text-slate-700 shrink-0 border border-slate-200">
                    <FileText size={20} />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-semibold text-slate-900 font-heading">Upload Invoice / Bill</DialogTitle>
                    <p className="text-slate-500 text-[13px] mt-1 font-medium">Attach a document to this job</p>
                  </div>
                </div>

                <form onSubmit={handleUpload} className="px-6 py-5 space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Document Type</Label>
                    <Select name="invoiceType" defaultValue="Other">
                      <SelectTrigger className="h-9 text-sm rounded-md border-slate-300 shadow-sm focus:border-slate-500"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ServiceInvoice">Service Invoice</SelectItem>
                        <SelectItem value="AMCInvoice">AMC Invoice</SelectItem>
                        <SelectItem value="MaterialInvoice">Material Invoice</SelectItem>
                        <SelectItem value="WorkCompletionBill">Work Completion Bill</SelectItem>
                        <SelectItem value="ExpenseReceipt">Expense Receipt</SelectItem>
                        <SelectItem value="PaymentProof">Payment Proof</SelectItem>
                        <SelectItem value="VendorInvoice">Vendor Invoice</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">File (PDF, Image)</Label>
                    <Input type="file" name="file" required accept="image/*,application/pdf" className="text-sm rounded-md border-slate-300 shadow-sm focus:border-slate-500 cursor-pointer" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Amount (Optional)</Label>
                      <Input type="number" step="0.01" name="amount" placeholder="0.00" className="h-9 text-sm rounded-md border-slate-300 shadow-sm focus:border-slate-500 font-mono" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-slate-600 font-semibold text-[11px] uppercase tracking-wider">Description</Label>
                      <Input name="description" placeholder="Brief description" className="h-9 text-sm rounded-md border-slate-300 shadow-sm focus:border-slate-500" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-slate-100">
                    <Button type="button" variant="ghost" onClick={() => setIsUploadOpen(false)} className="text-slate-600 hover:bg-slate-100 h-9 px-4 text-[13px] font-semibold">Cancel</Button>
                    <Button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white h-9 px-6 text-[13px] font-semibold" disabled={loading}>
                      {loading ? 'Uploading...' : 'Upload File'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {job.invoices && job.invoices.length > 0 ? (
            <div className="space-y-3">
              {job.invoices.map((inv: any) => (
                <a key={inv.id} href={inv.fileUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-3 rounded-md border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 shadow-sm transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-100 rounded border border-slate-200 text-slate-500 group-hover:text-slate-900 transition-colors">
                      <FileText size={16} />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-slate-800 truncate max-w-[200px]" title={inv.fileUrl.split('/').pop()?.split('-').slice(1).join('-') || 'Uploaded File'}>
                        {inv.fileUrl.split('/').pop()?.split('-').slice(1).join('-') || 'Uploaded File'}
                      </p>
                      <p suppressHydrationWarning className="text-[11px] text-slate-500 font-medium uppercase tracking-wider mt-0.5">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {inv.amount && <span className="text-sm font-bold text-slate-900 font-mono">₹{inv.amount.toFixed(2)}</span>}
                </a>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-slate-500 text-center py-4 font-medium border border-dashed border-slate-200 rounded-md bg-slate-50">No invoices uploaded yet.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * AMC Charge Prompt — shown for vendor jobs without an AMC contract
 * when the vendor has active contracts available.
 */
function AmcChargePrompt({ jobId, contracts }: { jobId: string; contracts: any[] }) {
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(contracts[0]?.id || '');

  const handleCharge = async () => {
    if (!selectedId) return;
    setLoading(true);
    try {
      const res = await chargeFromAmcAction(jobId, selectedId);
      if (res.success) {
        toast.success(`Service charged from AMC. ${res.remainingServices} services remaining.`);
      } else {
        toast.error(res.error || 'Failed to charge from AMC');
      }
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 p-5 bg-slate-50 rounded-md border border-slate-200 text-start shadow-sm">
      <p className="text-[11px] font-semibold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5"><TrendingDown size={14} className="text-slate-500" /> AMC Available</p>
      <p className="text-[13px] text-slate-600 mb-4 font-medium">
        This vendor has active AMC contracts. Would you like to charge this service from a contract?
      </p>
      {contracts.length === 1 ? (
        <div className="flex items-center justify-between p-4 bg-white rounded-md border border-slate-300 mb-4 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-slate-900">{contracts[0].contractName || contracts[0].contractNumber}</p>
            <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider mt-1">
              {contracts[0].usedServices}/{contracts[0].totalServices} used
              ({contracts[0].totalServices - contracts[0].usedServices} remaining)
            </p>
          </div>
        </div>
      ) : (
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="mb-4 bg-white h-10 text-sm rounded-md border-slate-300 shadow-sm">
            <SelectValue placeholder="Select contract" />
          </SelectTrigger>
          <SelectContent>
            {contracts.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.contractName || c.contractNumber} — {c.totalServices - c.usedServices} remaining
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button
        size="sm"
        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold h-9 rounded-md"
        onClick={handleCharge}
        disabled={loading || !selectedId}
      >
        {loading ? 'Charging...' : 'Charge from AMC Contract'}
      </Button>
    </div>
  );
}
