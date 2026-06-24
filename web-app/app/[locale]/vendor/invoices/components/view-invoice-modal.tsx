"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Eye, FileText, CheckCircle2, IndianRupee, Clock, CalendarDays, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";

export function ViewInvoiceModal({ invoice }: { invoice: any }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("VendorInvoices");

  const payment = invoice.job?.payment;
  const isPaid = !!payment;
  const paymentDocs = payment?.documents || [];
  const amcContract = invoice.job?.amcContract;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" className="h-8 gap-1.5 text-slate-600 hover:text-slate-900 shadow-sm border-slate-200" />}>
        <Eye size={14} />
        {t("view") || "View"}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border-0 shadow-2xl rounded-2xl">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-brand-50 to-white -z-10" />
        
        <DialogHeader className="p-8 pb-4">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-brand-100 flex items-center justify-center text-brand-600">
              <FileText size={24} />
            </div>
            <div>
              <DialogTitle className="text-2xl font-bold font-heading text-slate-900">
                {t("invoiceDetails") || "Invoice Details"}
              </DialogTitle>
              <p className="text-sm font-medium text-slate-500 mt-1">
                {invoice.job?.outlet?.name || "Unknown Outlet"}
              </p>
            </div>
            <div className="ml-auto">
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm ${isPaid ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-amber-50 text-amber-600 border border-amber-200"}`}>
                {isPaid ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                {isPaid ? (t("paid") || "Paid") : (t("pending") || "Pending")}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="px-8 pb-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          
          {/* Invoice Information Section */}
          <section className="bg-white rounded-xl border border-slate-200/60 shadow-sm overflow-hidden">
             <div className="bg-slate-50/50 px-5 py-3 border-b border-slate-100">
               <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                 {t("billingInfo") || "Billing Information"}
               </h3>
             </div>
             <div className="p-5 grid grid-cols-2 gap-6">
               <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t("amount") || "Amount"}</p>
                  <p className="text-2xl font-black text-slate-900 flex items-center gap-1">
                    <IndianRupee size={20} className="text-slate-400" />
                    {invoice.amount?.toLocaleString() || "0"}
                  </p>
               </div>
               <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t("date") || "Date"}</p>
                  <p className="text-sm font-semibold text-slate-700 flex items-center gap-2 mt-2">
                    <CalendarDays size={16} className="text-slate-400" />
                    {format(new Date(invoice.createdAt), 'MMMM d, yyyy')}
                  </p>
               </div>
               <div className="col-span-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t("description") || "Description"}</p>
                  <p className="text-sm font-medium text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {invoice.description || "-"}
                  </p>
               </div>
               {invoice.fileUrl && (
                  <div className="col-span-2">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t("attachment") || "Attachment"}</p>
                    <a href={invoice.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100 transition-colors group">
                      <div className="flex items-center gap-3">
                         <div className="p-2 bg-white rounded-md text-brand-600 shadow-sm">
                           <FileText size={18} />
                         </div>
                         <span className="text-sm font-bold text-brand-700 group-hover:text-brand-800 transition-colors">
                           {invoice.fileUrl.split('/').pop()}
                         </span>
                      </div>
                      <ExternalLink size={16} className="text-brand-500 group-hover:text-brand-700" />
                    </a>
                  </div>
               )}
             </div>
          </section>

          {/* AMC Contract Section (If Applicable) */}
          {amcContract && (
            <section className="bg-brand-50/50 rounded-xl border border-brand-100 shadow-sm overflow-hidden">
               <div className="bg-brand-100/50 px-5 py-3 border-b border-brand-100">
                 <h3 className="text-sm font-bold text-brand-800 uppercase tracking-wide">
                   {t("amcCoverageApplied") || "AMC Coverage Applied"}
                 </h3>
               </div>
               <div className="p-5 grid grid-cols-2 gap-6">
                 <div>
                    <p className="text-[11px] font-bold text-brand-600/70 uppercase tracking-wider mb-1">{t("amcContractName") || "Contract Name"}</p>
                    <p className="text-sm font-bold text-brand-900">{amcContract.contractName || "-"}</p>
                 </div>
                 <div>
                    <p className="text-[11px] font-bold text-brand-600/70 uppercase tracking-wider mb-1">{t("amcContractNumber") || "Contract No."}</p>
                    <p className="text-sm font-bold text-brand-900 font-mono">{amcContract.contractNumber || "-"}</p>
                 </div>
               </div>
            </section>
          )}

          {/* Payment Information Section (If Paid) */}
          {isPaid && (
            <section className="bg-emerald-50/30 rounded-xl border border-emerald-100 shadow-sm overflow-hidden">
               <div className="bg-emerald-50/50 px-5 py-3 border-b border-emerald-100/60">
                 <h3 className="text-sm font-bold text-emerald-800 uppercase tracking-wide">
                   {t("paymentDetails") || "Payment Details"}
                 </h3>
               </div>
               <div className="p-5 grid grid-cols-2 gap-6">
                 <div>
                    <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-1">{t("paymentMethod") || "Method"}</p>
                    <p className="text-sm font-bold text-emerald-900">{payment.paymentMethod || "-"}</p>
                 </div>
                 <div>
                    <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-1">{t("paymentDate") || "Date Paid"}</p>
                    <p className="text-sm font-bold text-emerald-900">{payment.paymentDate ? format(new Date(payment.paymentDate), 'MMM d, yyyy') : "-"}</p>
                 </div>
                 <div>
                    <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-1">{t("referenceNumber") || "Reference No."}</p>
                    <p className="text-sm font-bold text-emerald-900 font-mono">{payment.referenceNumber || "-"}</p>
                 </div>
                 <div>
                    <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-1">{t("paidBy") || "Paid By"}</p>
                    <p className="text-sm font-bold text-emerald-900">{payment.paidBy || "-"}</p>
                 </div>
                 {payment.remarks && (
                   <div className="col-span-2">
                     <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-1">{t("paymentRemarks") || "Remarks"}</p>
                     <p className="text-sm font-medium text-emerald-800 bg-white/60 p-3 rounded-lg border border-emerald-100/50">
                       {payment.remarks}
                     </p>
                   </div>
                 )}
                 {paymentDocs.length > 0 && (
                   <div className="col-span-2">
                     <p className="text-[11px] font-bold text-emerald-600/70 uppercase tracking-wider mb-2">{t("paymentProofs") || "Payment Proofs"}</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {paymentDocs.map((doc: any, index: number) => (
                         <a key={doc.id} href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-lg border border-emerald-200/60 bg-emerald-50/50 hover:bg-emerald-100/80 transition-colors group">
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-white rounded-md text-emerald-600 shadow-sm">
                                <FileText size={18} />
                              </div>
                              <span className="text-sm font-bold text-emerald-700 group-hover:text-emerald-800 transition-colors truncate max-w-[120px]">
                                {t("proof") || "Proof"} {index + 1}
                              </span>
                           </div>
                           <ExternalLink size={16} className="text-emerald-500 group-hover:text-emerald-700 flex-shrink-0" />
                         </a>
                       ))}
                     </div>
                   </div>
                 )}
               </div>
            </section>
          )}

        </div>
      </DialogContent>
    </Dialog>
  );
}
