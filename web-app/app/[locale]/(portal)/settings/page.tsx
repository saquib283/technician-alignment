'use client';

import { useActionState, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Save, ShieldAlert, KeyRound, MapPin, Star, Settings2, ShieldCheck, Loader2 } from 'lucide-react';
import { saveSettingsAction } from '@/actions/settings';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

const initialState = { success: false, message: '', error: '' };

export default function SettingsPage() {
  const t = useTranslations('Settings');
  const [state, formAction, isPending] = useActionState(saveSettingsAction, initialState);

  // Optimistic UI state
  const [formData, setFormData] = useState({
    otpExpiry: 5,
    otpCooldown: 30,
    geoFenceRadius: 100,
    lowRatingThreshold: 2
  });

  const { data: remoteSettings, isLoading } = useQuery<Record<string, string>>({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings'),
  });

  useEffect(() => {
    if (remoteSettings) {
       
      setFormData({
        otpExpiry: parseInt(remoteSettings.otpExpiry || '5', 10),
        otpCooldown: parseInt(remoteSettings.otpCooldown || '30', 10),
        geoFenceRadius: parseInt(remoteSettings.geoFenceRadius || '100', 10),
        lowRatingThreshold: parseInt(remoteSettings.lowRatingThreshold || '2', 10),
      });
    }
  }, [remoteSettings]);

  const tToast = useTranslations('Toasts');

  useEffect(() => {
    if (state.success && state.message) {
      toast.success(tToast('settingsSaved'));
    } else if (state.error) {
      toast.error(tToast('settingsSaveFailed'));
    }
  }, [state, tToast]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="w-12 h-12 animate-spin text-brand-500 mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">{t('loadingSettings')}</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-8 max-w-5xl mx-auto pb-12"
    >
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Settings2 size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('systemSettings')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-500 shrink-0" /> 
                {t('settingsDescription')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form action={formAction} className="space-y-8">
        <motion.div variants={itemVariants}>
          <Card className="relative overflow-hidden border-slate-200/60 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
            <div className="absolute -end-8 -top-8 h-32 w-32 rounded-full bg-brand-100 opacity-20 blur-3xl" />
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <CardTitle className="flex items-center gap-3 text-xl font-semibold text-slate-850 font-heading">
                <div className="p-2.5 rounded-xl bg-brand-50 border border-brand-100 text-brand-600">
                  <KeyRound size={20} />
                </div>
                {t('authOtpConfig')}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700">{t('otpExpiry')}</label>
                <div className="relative">
                  <Input
                    type="number"
                    name="otpExpiry"
                    value={formData.otpExpiry}
                    onChange={e => setFormData({ ...formData, otpExpiry: Number(e.target.value) })}
                    min={1}
                    max={60}
                    className="h-12 border-slate-200 focus-visible:ring-brand-500 bg-slate-50/50 font-medium text-lg px-4"
                  />
                </div>
                <p className="text-sm text-slate-500">{t('otpExpiryDescription')}</p>
              </div>
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700">{t('resendCooldown')}</label>
                <Input
                  type="number"
                  name="otpCooldown"
                  value={formData.otpCooldown}
                  onChange={e => setFormData({ ...formData, otpCooldown: Number(e.target.value) })}
                  min={10}
                  max={300}
                  className="h-12 border-slate-200 focus-visible:ring-brand-500 bg-slate-50/50 font-medium text-lg px-4"
                />
                <p className="text-sm text-slate-500">{t('resendCooldownDescription')}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="relative overflow-hidden border-slate-200/60 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
            <div className="absolute -end-8 -top-8 h-32 w-32 rounded-full bg-indigo-100 opacity-20 blur-3xl" />
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <CardTitle className="flex items-center gap-3 text-xl font-semibold text-slate-850 font-heading">
                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
                  <Settings2 size={20} />
                </div>
                {t('displayLanguage')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3 max-w-md">
                <label className="text-sm font-bold text-slate-700">{t('displayLanguage')}</label>
                <div className="pt-2">
                  <LanguageSwitcher />
                </div>
                <p className="text-sm text-slate-500 mt-2">{t('selectLanguage')}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="relative overflow-hidden border-slate-200/60 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
            <div className="absolute -end-8 -top-8 h-32 w-32 rounded-full bg-blue-100 opacity-20 blur-3xl" />
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <CardTitle className="flex items-center gap-3 text-xl font-semibold text-slate-850 font-heading">
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-600">
                  <MapPin size={20} />
                </div>
                {t('locationGeoFence')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3 max-w-md">
                <label className="text-sm font-bold text-slate-700">{t('defaultRadius')}</label>
                <div className="relative">
                  <Input
                    type="number"
                    name="geoFenceRadius"
                    value={formData.geoFenceRadius}
                    onChange={e => setFormData({ ...formData, geoFenceRadius: Number(e.target.value) })}
                    min={10}
                    className="h-12 border-slate-200 focus-visible:ring-blue-500 bg-slate-50/50 font-medium text-lg px-4 ps-12"
                  />
                  <MapPin className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                </div>
                <p className="text-sm text-slate-500">{t('defaultRadiusDescription')}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="relative overflow-hidden border-slate-200/60 shadow-sm hover:shadow-md transition-shadow rounded-2xl border-s-4 border-s-amber-400">
            <div className="absolute -end-8 -top-8 h-32 w-32 rounded-full bg-amber-100 opacity-20 blur-3xl" />
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <CardTitle className="flex items-center gap-3 text-xl font-semibold text-slate-850 font-heading">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
                  <Star size={20} />
                </div>
                {t('ratingsOperationsEscalations')}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700">{t('ratingScale')}</label>
                <Input 
                  type="text" 
                  value={t('ratingScaleValue')} 
                  disabled 
                  className="h-12 bg-slate-100/70 text-slate-500 border-slate-200 cursor-not-allowed font-medium px-4" 
                />
                <p className="text-sm text-slate-500">{t('ratingScaleDescription')}</p>
              </div>
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  {t('lowRatingAlertThreshold')}
                  <ShieldAlert size={14} className="text-amber-500" />
                </label>
                <Input
                  type="number"
                  name="lowRatingThreshold"
                  value={formData.lowRatingThreshold}
                  onChange={e => setFormData({ ...formData, lowRatingThreshold: Number(e.target.value) })}
                  min={1}
                  max={5}
                  className="h-12 border-slate-200 focus-visible:ring-amber-500 bg-slate-50/50 font-medium text-lg px-4"
                />
                <p className="text-sm text-slate-500">{t('lowRatingAlertDescription')}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="flex justify-end pt-6 sticky bottom-6 z-20">
          <Button 
            type="submit" 
            disabled={isPending} 
            className="h-12 px-8 text-base font-semibold rounded-xl shadow-md shadow-brand-500/10 hover:shadow-lg hover:shadow-brand-500/20 transition-all bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-700 hover:to-brand-600 text-white gap-3 cursor-pointer border border-brand-500/20"
          >
            {isPending ? (
              <><Loader2 className="animate-spin w-4 h-4" /> {t('savingConfig')}</>
            ) : (
              <><Save className="w-4 h-4" /> {t('saveGlobalConfig')}</>
            )}
          </Button>
        </motion.div>
      </form>
    </motion.div>
  );
}
