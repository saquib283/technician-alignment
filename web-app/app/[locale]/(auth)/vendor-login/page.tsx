'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { otpLoginAction } from '@/actions/auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Mail, KeyRound, Loader2, ArrowRight } from 'lucide-react';
import { Particles } from '@/components/ui/particles';

const OtpLoginSchema = z.object({
  email: z.string().email(),
  otp: z.string().min(4, 'OTP must be at least 4 digits'),
});

type OtpLoginForm = z.infer<typeof OtpLoginSchema>;

function VendorLoginFormContent() {
  const [isPending, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('from') || '/dashboard';
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [emailValue, setEmailValue] = useState('');
  
  const { register, handleSubmit, formState: { errors } } = useForm<OtpLoginForm>({
    resolver: zodResolver(OtpLoginSchema),
    defaultValues: { email: '', otp: '123456' }, // Pre-filled OTP for MVP
  });

  const onSendOtp = () => {
    if (!emailValue || !emailValue.includes('@')) {
      toast.error('Please enter a valid email');
      return;
    }
    // Mock sending OTP
    toast.success('OTP sent to your email! (Use 123456 for testing)');
    setStep('otp');
  };

  const onSubmit = (data: OtpLoginForm) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append('email', data.email);
      formData.append('otp', data.otp);
      formData.append('redirectTo', callbackUrl);
      
      const res = await otpLoginAction(formData);
      if (res?.error) {
        toast.error(res.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-slate-700">Email Address</label>
        <div className="relative group">
          <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
            <Mail className="h-5 w-5 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
          </div>
          <Input 
            type="email" 
            placeholder="you@vendor.com"
            {...register('email')}
            disabled={step === 'otp'}
            onChange={(e) => setEmailValue(e.target.value)}
            className={`h-10 ps-11 rounded-md bg-slate-50/50 border-slate-200/60 hover:bg-slate-100/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 text-[14px] font-medium text-slate-900 shadow-none transition-all placeholder:text-slate-400 ${errors.email ? 'border-red-300 ring-4 ring-red-500/10 bg-red-50/50 focus:bg-white' : ''}`}
          />
        </div>
        {errors.email && <p className="text-xs font-medium text-red-500">{errors.email.message}</p>}
      </div>

      {step === 'otp' && (
        <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <label className="block text-[13px] font-semibold text-slate-700">One-Time Password (OTP)</label>
            <button type="button" onClick={onSendOtp} className="text-[13px] font-semibold text-brand-600 hover:text-brand-700 transition-colors">
              Resend
            </button>
          </div>
          <div className="relative group">
            <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
              <KeyRound className="h-5 w-5 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
            </div>
            <Input 
              type="text"
              placeholder="Enter 6-digit OTP" 
              {...register('otp')}
              className={`h-10 ps-11 rounded-md bg-slate-50/50 border-slate-200/60 hover:bg-slate-100/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 text-[14px] font-bold tracking-widest text-slate-900 shadow-none transition-all placeholder:text-slate-400 placeholder:font-normal placeholder:tracking-normal ${errors.otp ? 'border-red-300 ring-4 ring-red-500/10 bg-red-50/50 focus:bg-white' : ''}`}
            />
          </div>
          {errors.otp && <p className="text-xs font-medium text-red-500 ps-1">{errors.otp.message}</p>}
        </div>
      )}

      <div className="pt-2">
        {step === 'email' ? (
          <Button 
            type="button" 
            onClick={onSendOtp}
            className="w-full h-10 rounded-md font-semibold text-[14px] bg-brand-600 hover:bg-brand-700 text-white shadow-md transition-all duration-200" 
          >
            Send Verification Code
          </Button>
        ) : (
          <Button 
            type="submit" 
            className="w-full h-10 rounded-md font-semibold text-[14px] bg-brand-600 hover:bg-brand-700 text-white shadow-md transition-all duration-200" 
            disabled={isPending}
          >
            {isPending ? (
              <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> Verifying...</span>
            ) : (
              <span className="flex items-center gap-2">Sign In <ArrowRight className="w-4 h-4" /></span>
            )}
          </Button>
        )}
      </div>
    </form>
  );
}

export default function VendorLoginPage() {
  return (
    <div className="flex w-full min-h-screen items-center justify-center relative bg-slate-900 overflow-hidden">
        
        {/* Animated Background Orbs */}
        <div className="absolute top-[-10%] start-[-10%] w-[50%] h-[50%] rounded-full bg-brand-500/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-[-10%] end-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/20 blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '5s', animationDelay: '2s' }} />

        {/* Moving Particles Effect */}
        <Particles particleCount={100} color="100, 200, 255" />
        
        <div className="w-full max-w-[450px] px-6 py-12 relative z-10 animate-slide-up">
          <div className="bg-white p-10 sm:p-12 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-slate-100">
            <div className="mb-10 flex flex-col items-center text-center">
              <div className="mb-4">
                <Image src="/app_logo.png" alt="App Logo" width={140} height={140} className="object-contain" priority />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-800">Partner Portal</h1>
              <p className="mt-2 text-[15px] font-medium text-slate-500">Sign in with your email to receive a secure code.</p>
            </div>

            <Suspense fallback={<div className="text-center text-slate-400 py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}>
              <VendorLoginFormContent />
            </Suspense>
          </div>

          <div className="mt-8 text-center text-slate-400">
            <p className="text-[13px] font-medium">
              Are you an internal employee? <Link href="/login" className="text-white hover:underline">Log in here</Link>
            </p>
          </div>
        </div>
    </div>
  );
}
