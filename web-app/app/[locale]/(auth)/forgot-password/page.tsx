'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Particles } from '@/components/ui/particles';

export default function ForgotPasswordPage() {
  const t = useTranslations('ForgotPassword');
  
  const EmailSchema = z.string().email(t('invalidEmail'));
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const validation = EmailSchema.safeParse(email);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setIsLoading(true);
    try {
      // MOCK: Replace with real API call
      // await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || t('somethingWentWrong'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      {/* Animated Background Orbs */}
      <div className="absolute top-[-10%] start-[-10%] w-[50%] h-[50%] rounded-full bg-brand-400/10 blur-[100px] animate-pulse pointer-events-none" style={{ animationDuration: '4s' }} />
      <div className="absolute bottom-[-10%] end-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/10 blur-[100px] animate-pulse pointer-events-none" style={{ animationDuration: '5s', animationDelay: '2s' }} />
      <div className="absolute top-[40%] end-[20%] w-[30%] h-[30%] rounded-full bg-purple-400/10 blur-[80px] animate-pulse pointer-events-none" style={{ animationDuration: '6s', animationDelay: '1s' }} />

      {/* Moving Particles Effect */}
      <Particles particleCount={60} color="100, 116, 139" />

      <div className="w-full max-w-md animate-slide-up relative z-10">
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl p-8 sm:p-10 flex flex-col">
          <div className="mb-8 text-center flex flex-col items-center">
            <div className="mb-4">
              <Image src="/app_logo.png" alt="App Logo" width={80} height={80} className="object-contain" priority />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-800">{t('resetPasswordTitle')}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{t('resetPasswordDesc')}</p>
          </div>

          {success ? (
            <div className="space-y-6 text-center">
              <div className="rounded-xl bg-brand-50 p-4 text-brand-700 border border-brand-100 font-medium text-sm">
                {t('successMessage')}
              </div>
              <Button asChild variant="outline" className="w-full h-10 rounded-lg border-slate-200 text-slate-700 hover:bg-slate-50">
                <Link href="/login">{t('backToLogin')}</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-1.5">
                <label className="ms-0.5 block text-[13px] font-semibold text-slate-500">{t('emailLabel')}</label>
                <Input 
                  type="email" 
                  placeholder={t('emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`h-10 rounded-lg bg-white border-slate-200 hover:border-slate-300 transition-colors text-slate-700 ${error ? 'border-red-500 hover:border-red-500 focus-visible:ring-red-500' : ''}`}
                />
                {error && <p className="mt-1.5 text-[13px] font-medium text-red-500 ms-0.5">{error}</p>}
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <Button type="submit" className="w-full h-10 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium shadow-sm transition-all" disabled={isLoading}>
                  {isLoading ? t('sending') : t('sendResetLink')}
                </Button>
                <Button asChild variant="ghost" className="w-full h-10 rounded-lg text-slate-600 hover:bg-slate-100">
                  <Link href="/login">{t('cancel')}</Link>
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
