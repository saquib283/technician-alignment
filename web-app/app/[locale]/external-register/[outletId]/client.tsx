'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { checkExistingExternalTech, registerExternalTechnician } from '@/actions/external-register';
import {
  Building2, Phone, User, Camera, Loader2, ArrowRight,
  ShieldCheck, CheckCircle, Copy, Smartphone, Briefcase, KeyRound
} from 'lucide-react';
import { useTranslations } from 'next-intl';

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
  });

type Outlet = { id: string; name: string; address: string; city: string };

export function ExternalRegistrationClient({ outlet }: { outlet: Outlet }) {
  const [step, setStep] = useState<'phone' | 'returning' | 'register' | 'selfie' | 'success'>('phone');
  const [phone, setPhone] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selfieBase64, setSelfieBase64] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    companyName: '',
    workSpecialization: '',
  });

  const [returningUser, setReturningUser] = useState<any>(null);
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);
  const tToast = useTranslations('Toasts');

  const handlePhoneCheck = async () => {
    if (phone.length < 10) {
      toast.error(tToast('validPhoneRequired'));
      return;
    }
    setIsChecking(true);
    const res = await checkExistingExternalTech(phone);
    if (res.exists && res.user) {
      setReturningUser(res.user);
      setStep('returning');
    } else {
      setStep('register');
    }
    setIsChecking(false);
  };

  const handleSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      setSelfieBase64(base64);
    } catch {
      toast.error(tToast('photoCaptureFailed'));
    }
  };

  const handleRegister = async () => {
    if (!formData.name.trim()) {
      toast.error(tToast('nameRequired'));
      return;
    }
    if (!selfieBase64) {
      toast.error(tToast('selfieRequired'));
      return;
    }
    setIsSubmitting(true);
    const res = await registerExternalTechnician(outlet.id, {
      name: formData.name,
      phone,
      companyName: formData.companyName,
      workSpecialization: formData.workSpecialization,
      selfieUrl: selfieBase64,
    });
    if (res.success) {
      if (res.credentials) setCredentials(res.credentials);
      setStep('success');
    } else {
      toast.error(tToast('registrationFailed'));
    }
    setIsSubmitting(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(tToast('copiedClipboard'));
  };

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white px-6 py-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.15),transparent_60%)]" />
        <div className="relative z-10">
          <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10">
            <Building2 size={28} className="text-brand-300" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">{outlet.name}</h1>
          <p className="text-slate-400 text-sm font-medium mt-1">{outlet.address}</p>
          <div className="mt-4 inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-xs font-bold text-brand-300 border border-white/10">
            <ShieldCheck size={14} /> Vendor Registration Portal
          </div>
        </div>
      </div>

      <div className="p-6 flex-1">
        {/* Step: Phone */}
        {step === 'phone' && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Welcome, Technician</h2>
              <p className="text-slate-500 mt-2 font-medium">Enter your phone number to get started.</p>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Mobile Number</label>
              <div className="relative">
                <Phone size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter 10-digit mobile"
                  className="h-14 ps-12 text-lg bg-slate-50 border-slate-200 rounded-xl font-medium"
                  maxLength={10}
                />
              </div>
            </div>
            <Button
              onClick={handlePhoneCheck}
              disabled={phone.length < 10 || isChecking}
              className="w-full h-14 text-lg font-bold rounded-xl shadow-md bg-brand-600 hover:bg-brand-700"
            >
              {isChecking ? <Loader2 className="animate-spin me-2" /> : <ArrowRight className="rtl:rotate-180 me-2" />}
              Continue
            </Button>
          </div>
        )}

        {/* Step: Returning User */}
        {step === 'returning' && returningUser && (
          <div className="space-y-6 animate-fade-in text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle size={40} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">Welcome Back!</h2>
              <p className="text-slate-500 mt-2 font-medium">
                You&apos;re already registered as <strong className="text-slate-800">{returningUser.name}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-start space-y-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Your Login Credentials</p>
              <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                  <p className="text-sm font-semibold text-slate-800 font-mono">{returningUser.email}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => copyToClipboard(returningUser.email)} className="text-slate-400 hover:text-brand-600">
                  <Copy size={16} />
                </Button>
              </div>
            </div>

            <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100 text-center">
              <Smartphone size={28} className="text-blue-500 mx-auto mb-3" />
              <p className="text-sm font-bold text-blue-900">Use the Mobile App</p>
              <p className="text-xs text-blue-700 mt-1 font-medium">Open the Technician Alignment app and log in with your credentials to view your assigned jobs.</p>
            </div>

            <Button variant="outline" onClick={() => { setStep('phone'); setPhone(''); }} className="w-full h-12 rounded-xl font-bold">
              Go Back
            </Button>
          </div>
        )}

        {/* Step: Registration Form */}
        {step === 'register' && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-4">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Register as Vendor</h2>
              <p className="text-slate-500 mt-2 font-medium">Fill in your details to create your account.</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Full Name *</label>
                <div className="relative">
                  <User size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                    placeholder="Your full name"
                    className="h-14 ps-12 text-lg bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Company / Contractor</label>
                <div className="relative">
                  <Building2 size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={formData.companyName}
                    onChange={(e) => setFormData(p => ({ ...p, companyName: e.target.value }))}
                    placeholder="e.g. Acme Services"
                    className="h-14 ps-12 text-lg bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Specialization</label>
                <div className="relative">
                  <Briefcase size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={formData.workSpecialization}
                    onChange={(e) => setFormData(p => ({ ...p, workSpecialization: e.target.value }))}
                    placeholder="e.g. Electrician, Plumber"
                    className="h-14 ps-12 text-lg bg-slate-50 border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <Button
              onClick={() => setStep('selfie')}
              disabled={!formData.name.trim()}
              className="w-full h-14 text-lg font-bold rounded-xl shadow-md bg-brand-600 hover:bg-brand-700"
            >
              Next: Take Selfie <ArrowRight className="rtl:rotate-180 ms-2" size={20} />
            </Button>
          </div>
        )}

        {/* Step: Selfie */}
        {step === 'selfie' && (
          <div className="space-y-6 animate-fade-in text-center">
            <div className="mb-4">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Verification Selfie</h2>
              <p className="text-slate-500 mt-2 font-medium">Required for security verification.</p>
            </div>

            <div className="relative w-56 h-56 mx-auto border-4 border-dashed border-slate-200 rounded-full overflow-hidden flex items-center justify-center bg-slate-50 hover:border-brand-300 hover:bg-brand-50/50 transition-all cursor-pointer group shadow-inner">
              {selfieBase64 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={selfieBase64} alt="Selfie" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                    <Camera size={28} className="mb-2" />
                    <span className="font-bold text-sm">Retake</span>
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-400 group-hover:text-brand-600">
                  <Camera size={44} className="mx-auto mb-2" />
                  <span className="font-bold text-sm">Tap to Capture</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                capture="user"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={handleSelfieUpload}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setStep('register')} className="h-14 px-6 rounded-xl font-bold">
                Back
              </Button>
              <Button
                onClick={handleRegister}
                disabled={isSubmitting || !selfieBase64}
                className="flex-1 h-14 text-lg font-bold rounded-xl shadow-md bg-emerald-600 hover:bg-emerald-700"
              >
                {isSubmitting ? <Loader2 className="animate-spin me-2" /> : <ShieldCheck className="me-2" size={20} />}
                Complete Registration
              </Button>
            </div>
          </div>
        )}

        {/* Step: Success */}
        {step === 'success' && (
          <div className="space-y-6 animate-fade-in text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle size={40} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">Registration Complete!</h2>
              <p className="text-slate-500 mt-2 font-medium">Your account has been created. Save your login credentials below.</p>
            </div>

            {credentials && (
              <div className="bg-slate-900 rounded-2xl p-6 text-start space-y-4 shadow-xl">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <KeyRound size={14} /> Your Login Credentials
                </p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-800 p-3 rounded-xl">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Email / Login ID</p>
                      <p className="text-sm font-semibold text-white font-mono">{credentials.email}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(credentials.email)} className="text-slate-400 hover:text-white">
                      <Copy size={16} />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between bg-slate-800 p-3 rounded-xl">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Password</p>
                      <p className="text-lg font-black text-emerald-400 font-mono tracking-widest">{credentials.password}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(credentials.password)} className="text-slate-400 hover:text-white">
                      <Copy size={16} />
                    </Button>
                  </div>
                </div>
                <p className="text-[11px] text-amber-400 font-semibold text-center pt-2">⚠️ Save these credentials. You will need them to log into the mobile app.</p>
              </div>
            )}

            <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100">
              <Smartphone size={28} className="text-blue-500 mx-auto mb-3" />
              <p className="text-sm font-bold text-blue-900">Download the Mobile App</p>
              <p className="text-xs text-blue-700 mt-1 font-medium">Use the Technician Alignment mobile app on your next visit for the best experience.</p>
            </div>

            <p className="text-sm text-slate-400 font-medium">The outlet manager will assign you work shortly. You can close this page.</p>
          </div>
        )}
      </div>
    </div>
  );
}
