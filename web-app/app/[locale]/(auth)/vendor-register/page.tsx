'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';
import { Mail, Building2, Phone, MapPin, ArrowRight, Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { Particles } from '@/components/ui/particles';

const VendorRegisterSchema = z.object({
  companyName: z.string().min(2, 'Company name is required'),
  contactName: z.string().min(2, 'Contact name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(10, 'Valid phone required'),
  taxId: z.string().min(5, 'Tax ID / GST required'),
  address: z.string().min(10, 'Full address required'),
});

type VendorRegisterForm = z.infer<typeof VendorRegisterSchema>;

export default function VendorRegisterPage() {
  const [isPending, setIsPending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const { register, handleSubmit, formState: { errors } } = useForm<VendorRegisterForm>({
    resolver: zodResolver(VendorRegisterSchema),
  });

  const onSubmit = async (data: VendorRegisterForm) => {
    setIsPending(true);
    // Simulate API call to register vendor
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsPending(false);
    setIsSuccess(true);
    toast.success('Registration request submitted successfully!');
  };

  return (
    <div className="flex w-full min-h-screen items-center justify-center relative bg-slate-900 overflow-hidden py-12">
        {/* Animated Background Orbs */}
        <div className="absolute top-[-10%] start-[-10%] w-[50%] h-[50%] rounded-full bg-brand-500/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-[-10%] end-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '5s', animationDelay: '2s' }} />

        <Particles particleCount={100} color="100, 200, 255" />
        
        <div className="w-full max-w-[600px] px-6 relative z-10 animate-slide-up">
          <div className="bg-white p-8 sm:p-10 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-slate-100">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4">
                <Image src="/app_logo.png" alt="App Logo" width={140} height={140} className="object-contain" priority />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-800">Become a Partner</h1>
              <p className="mt-2 text-[15px] font-medium text-slate-500">Apply to join our vendor network.</p>
            </div>

            {isSuccess ? (
              <div className="text-center py-8 space-y-4 animate-in zoom-in">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Application Received!</h3>
                <p className="text-slate-500 text-sm max-w-[300px] mx-auto">
                  We&apos;ve received your application. Our vendor management team will review your details and reach out to you within 24-48 hours.
                </p>
                <div className="pt-6">
                  <Button asChild className="rounded-md font-semibold bg-brand-600 hover:bg-brand-700">
                    <Link href="/">Back to Home</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[13px] font-semibold text-slate-700">Company Name</label>
                    <div className="relative group">
                      <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
                        <Building2 className="h-4 w-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                      </div>
                      <Input 
                        placeholder="Acme Facilities LLC"
                        {...register('companyName')}
                        className={`h-10 ps-11 rounded-md bg-slate-50 border-slate-200 text-[14px] ${errors.companyName ? 'border-red-300' : ''}`}
                      />
                    </div>
                    {errors.companyName && <p className="text-xs text-red-500">{errors.companyName.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[13px] font-semibold text-slate-700">Tax ID / GST Number</label>
                    <div className="relative group">
                      <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
                        <FileText className="h-4 w-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                      </div>
                      <Input 
                        placeholder="GST123456789"
                        {...register('taxId')}
                        className={`h-10 ps-11 rounded-md bg-slate-50 border-slate-200 text-[14px] ${errors.taxId ? 'border-red-300' : ''}`}
                      />
                    </div>
                    {errors.taxId && <p className="text-xs text-red-500">{errors.taxId.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[13px] font-semibold text-slate-700">Primary Contact Name</label>
                  <Input 
                    placeholder="John Doe"
                    {...register('contactName')}
                    className={`h-10 rounded-md bg-slate-50 border-slate-200 text-[14px] ${errors.contactName ? 'border-red-300' : ''}`}
                  />
                  {errors.contactName && <p className="text-xs text-red-500">{errors.contactName.message}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[13px] font-semibold text-slate-700">Email Address</label>
                    <div className="relative group">
                      <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
                        <Mail className="h-4 w-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                      </div>
                      <Input 
                        type="email" 
                        placeholder="john@acme.com"
                        {...register('email')}
                        className={`h-10 ps-11 rounded-md bg-slate-50 border-slate-200 text-[14px] ${errors.email ? 'border-red-300' : ''}`}
                      />
                    </div>
                    {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[13px] font-semibold text-slate-700">Phone Number</label>
                    <div className="relative group">
                      <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
                        <Phone className="h-4 w-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                      </div>
                      <Input 
                        type="tel" 
                        placeholder="+1 (555) 000-0000"
                        {...register('phone')}
                        className={`h-10 ps-11 rounded-md bg-slate-50 border-slate-200 text-[14px] ${errors.phone ? 'border-red-300' : ''}`}
                      />
                    </div>
                    {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[13px] font-semibold text-slate-700">Company Address</label>
                  <div className="relative group">
                    <div className="absolute start-0 top-3 w-11 flex items-center justify-center pointer-events-none">
                      <MapPin className="h-4 w-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                    </div>
                    <textarea 
                      placeholder="123 Business Ave, Suite 100, City, State, ZIP"
                      {...register('address')}
                      className={`w-full min-h-[80px] p-3 ps-11 rounded-md bg-slate-50 border border-slate-200 text-[14px] focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all ${errors.address ? 'border-red-300' : ''}`}
                    />
                  </div>
                  {errors.address && <p className="text-xs text-red-500">{errors.address.message}</p>}
                </div>

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-11 rounded-md font-semibold text-[15px] bg-brand-600 hover:bg-brand-700 text-white shadow-md transition-all duration-200" 
                    disabled={isPending}
                  >
                    {isPending ? (
                      <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> Submitting...</span>
                    ) : (
                      <span className="flex items-center gap-2">Submit Application <ArrowRight className="w-4 h-4" /></span>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="mt-8 text-center text-slate-400">
            <p className="text-[13px] font-medium">
              Already a partner? <Link href="/vendor-login" className="text-white hover:underline">Sign in here</Link>
            </p>
          </div>
        </div>
    </div>
  );
}
