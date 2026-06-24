"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ShieldAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function VendorTermsModal({ vendorName }: { vendorName: string }) {
  const [open, setOpen] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const router = useRouter();

  const handleAccept = async () => {
    setIsAccepting(true);
    try {
      const res = await fetch('/api/vendor/terms', { method: 'POST' });
      const data = await res.json();
      
      if (data.success) {
        toast.success("Terms accepted successfully.");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(data.error?.message || "Failed to accept terms");
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden flex flex-col max-h-[90vh] bg-white border-slate-200 rounded-xl shadow-2xl">
        <div className="relative p-6 sm:p-8 bg-slate-50 border-b border-slate-200 shrink-0">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-brand-100 rounded-lg flex items-center justify-center border border-brand-200 text-brand-700">
                <ShieldAlert size={20} />
              </div>
              <div>
                <DialogTitle className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
                  Welcome to the Vendor Portal
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500 font-medium mt-1">
                  {vendorName}, please review and accept our Terms & Conditions to proceed.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto bg-white p-6 sm:p-8">
          <div className="prose prose-sm prose-slate max-w-none">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Terms & Conditions and Privacy Policy</h3>
            
            <p className="mb-4">By accessing and using the Technician Alignment Vendor Portal, you agree to comply with and be bound by the following terms and conditions of use. Please review these terms carefully.</p>
            
            <h4 className="font-bold text-slate-800 mt-6 mb-2">1. Portal Usage & Responsibilities</h4>
            <p className="mb-4">As a registered vendor, you are responsible for maintaining the confidentiality of your portal access link and ensuring that all assigned jobs are completed in accordance with the agreed Service Level Agreements (SLAs).</p>
            
            <h4 className="font-bold text-slate-800 mt-6 mb-2">2. Data Privacy & Confidentiality</h4>
            <p className="mb-4">You agree to keep all customer data, job details, and outlet information strictly confidential. Data provided through this portal is solely for the purpose of executing requested maintenance services and must not be shared with unauthorized third parties.</p>
            
            <h4 className="font-bold text-slate-800 mt-6 mb-2">3. External Technician Compliance</h4>
            <p className="mb-4">Any external technicians dispatched under your organization must carry valid government-issued identification and comply with the physical onboarding requirements at each outlet. You are responsible for the conduct and quality of work of your dispatched personnel.</p>
            
            <h4 className="font-bold text-slate-800 mt-6 mb-2">4. Termination of Access</h4>
            <p className="mb-4">We reserve the right to revoke portal access or terminate your vendor agreement if these terms are violated, or if performance consistently falls below acceptable standards.</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 border-t border-slate-100 flex gap-4 bg-slate-50 shrink-0 justify-end">
          <Button onClick={handleAccept} disabled={isAccepting} className="h-12 px-8 gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm transition-all w-full sm:w-auto">
            {isAccepting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
            I Accept the Terms & Conditions
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
