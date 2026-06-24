'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema } from '@/schemas';
import { z } from 'zod';
import { loginAction } from '@/actions/auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Lock, Mail, ArrowRight, ShieldCheck, Loader2, MapPin, Clock, QrCode, BarChart3, Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Particles } from '@/components/ui/particles';

type LoginForm = z.infer<typeof LoginSchema>;

function LoginFormContent() {
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('from') || '/dashboard';
  const t = useTranslations('Login');
  
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (data: LoginForm) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append('email', data.email);
      formData.append('password', data.password);
      formData.append('redirectTo', callbackUrl);
      
      const res = await loginAction(formData);
      if (res?.error) {
        toast.error(res.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-slate-700">{t('emailAddress')}</label>
        <div className="relative group">
          <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
            <Mail className="h-5 w-5 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
          </div>
          <Input 
            type="email" 
            placeholder={t('emailPlaceholder')}
            {...register('email')}
            className={`h-10 ps-11 rounded-md bg-slate-50/50 border-slate-200/60 hover:bg-slate-100/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 text-[14px] font-medium text-slate-900 shadow-none transition-all placeholder:text-slate-400 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#fff] [&:-webkit-autofill]:-webkit-text-fill-color-slate-900 ${errors.email ? 'border-red-300 ring-4 ring-red-500/10 bg-red-50/50 focus:bg-white' : ''}`}
          />
        </div>
        {errors.email && <p className="text-xs font-medium text-red-500">{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-[13px] font-semibold text-slate-700">{t('password')}</label>
          <Link href="/forgot-password" className="text-[13px] font-semibold text-brand-600 hover:text-brand-700 transition-colors">
            {t('forgotPassword')}
          </Link>
        </div>
        <div className="relative group">
          <div className="absolute start-0 top-0 bottom-0 w-11 flex items-center justify-center pointer-events-none">
            <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
          </div>
          <Input 
            type={showPassword ? "text" : "password"}
            placeholder={t('passwordPlaceholder')} 
            {...register('password')}
            className={`h-10 ps-11 pe-11 rounded-md bg-slate-50/50 border-slate-200/60 hover:bg-slate-100/50 focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 text-[14px] font-medium text-slate-900 shadow-none transition-all placeholder:text-slate-400 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#fff] [&:-webkit-autofill]:-webkit-text-fill-color-slate-900 ${!showPassword ? 'tracking-widest' : ''} ${errors.password ? 'border-red-300 ring-4 ring-red-500/10 bg-red-50/50 focus:bg-white' : ''}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute end-0 top-0 bottom-0 w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && <p className="text-xs font-medium text-red-500 ps-1">{errors.password.message}</p>}
      </div>

      <div className="pt-2">
        <Button 
          type="submit" 
          className="w-full h-10 rounded-md font-semibold text-[14px] bg-brand-600 hover:bg-brand-700 text-white shadow-md transition-all duration-200" 
          disabled={isPending}
        >
          {isPending ? (
            <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> {t('signingIn')}</span>
          ) : (
            <span className="flex items-center gap-2">{t('signIn')}</span>
          )}
        </Button>
      </div>
    </form>
  );
}

export default function LoginPage() {
  const t = useTranslations('Login');

  const FEATURES = [
    { icon: MapPin, label: t('feature1Label'), desc: t('feature1Desc') },
    { icon: Clock, label: t('feature2Label'), desc: t('feature2Desc') },
    { icon: QrCode, label: t('feature3Label'), desc: t('feature3Desc') },
    { icon: BarChart3, label: t('feature4Label'), desc: t('feature4Desc') },
  ];

  return (
    <div className="flex w-full min-h-screen items-center justify-center relative bg-slate-50 overflow-hidden">
        
        {/* Animated Background Orbs */}
        <div className="absolute top-[-10%] start-[-10%] w-[50%] h-[50%] rounded-full bg-brand-400/10 blur-[100px] animate-pulse pointer-events-none" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-[-10%] end-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/10 blur-[100px] animate-pulse pointer-events-none" style={{ animationDuration: '5s', animationDelay: '2s' }} />
        <div className="absolute top-[40%] end-[20%] w-[30%] h-[30%] rounded-full bg-purple-400/10 blur-[80px] animate-pulse pointer-events-none" style={{ animationDuration: '6s', animationDelay: '1s' }} />

        {/* Moving Particles Effect */}
        <Particles particleCount={80} color="100, 116, 139" />
        
        <div className="w-full max-w-[500px] px-6 py-12 relative z-10 animate-slide-up">
          <div className="bg-white p-10 sm:p-12 rounded-md shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-slate-100">
            <div className="mb-10 flex flex-col items-center text-center">
              <div className="mb-4">
                <Image src="/app_logo.png" alt="App Logo" width={140} height={140} className="object-contain" priority />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-800">{t('welcomeBack')}</h1>
              <p className="mt-2 text-[15px] font-medium text-slate-500">{t('signInPrompt')}</p>
            </div>

            <Suspense fallback={<div className="text-center text-slate-400 py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>}>
              <LoginFormContent />
            </Suspense>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-slate-400">
            <ShieldCheck size={14} />
            <p className="text-[13px] font-medium">
              {t('secureConnection')}
            </p>
          </div>
        </div>
    </div>
  );
}
