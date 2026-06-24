'use client';

import { useState, useEffect, use } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalTechnicianSchema } from '@/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle, Camera, AlertCircle, Loader2, ArrowLeft, QrCode, ClipboardList, Trash2, ChevronRight, Check } from 'lucide-react';
import { submitManualOnboardingAction, getJobOnboardTokenAction } from '@/actions/onboard';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

type OnboardForm = z.infer<typeof ExternalTechnicianSchema>;

// Helper to convert File to Base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export default function VendorOnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: jobId } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  
  const [token, setToken] = useState<string | null>(null);
  const [isLoadingToken, setIsLoadingToken] = useState(true);
  
  const [flow, setFlow] = useState<'selection' | 'qr' | 'manual'>('selection');
  const [step, setStep] = useState(1);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [jobDetails, setJobDetails] = useState<{ type: string; outlet: string } | null>(null);

  // New state for base64 images
  const [idPhotoBase64, setIdPhotoBase64] = useState<string | null>(null);
  const [selfieBase64, setSelfieBase64] = useState<string | null>(null);
  const tToast = useTranslations('Toasts');

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<OnboardForm>({
    resolver: zodResolver(ExternalTechnicianSchema),
  });

  useEffect(() => {
    const fetchToken = async () => {
      const res = await getJobOnboardTokenAction(jobId);
      if (res.success && res.token) {
        setToken(res.token);
        if (res.jobDetails) {
          setJobDetails(res.jobDetails);
        }
      }
      setIsLoadingToken(false);
    };
    fetchToken();
  }, [jobId]);

  const handleIdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsOcrProcessing(true);
    setOcrError('');

    try {
      const base64 = await fileToBase64(file);
      setIdPhotoBase64(base64);

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('OCR Failed');

      const data = await res.json();
      
      // Auto-fill fields
      if (data.name) setValue('name', data.name);
      if (data.idNumber) setValue('idNumber', data.idNumber);
      if (data.address) setValue('address', data.address);
      
      setStep(2); // Auto advance to form review
    } catch (err) {
      console.error(err);
      setOcrError('Auto-fill failed — please enter details manually');
      setStep(2); // Still advance, just without pre-fill
    } finally {
      setIsOcrProcessing(false);
    }
  };

  const handleSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      setSelfieBase64(base64);
    } catch (error) {
      toast.error(tToast('photoCaptureFailed'));
    }
  };

  const onSubmit = async (data: OnboardForm) => {
    if (!session?.user?.id) return;
    if (!selfieBase64) {
      toast.error(tToast('selfieRequired'));
      return;
    }
    
    setIsSubmitting(true);
    try {
      const res = await submitManualOnboardingAction(jobId, session.user.id, {
        name: data.name,
        phone: data.phone,
        address: data.address,
        companyName: data.companyName,
        workSpecialization: data.workSpecialization,
        idNumber: data.idNumber,
        selfieUrl: selfieBase64,
        idPhotoUrl: idPhotoBase64 || undefined,
      });
      if (res.success) {
        setIsSuccess(true);
      } else {
        toast.error(tToast('detailsSubmitFailed'));
      }
    } catch (err) {
      console.error(err);
      toast.error(tToast('errorOccurred'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingToken) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4">
        <Loader2 className="animate-spin text-brand-500 mb-4" size={48} />
        <p className="text-slate-500">Loading Job Details...</p>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 animate-fade-in">
        <div className="bg-white shadow-xl p-10 rounded-3xl border border-slate-100 max-w-sm w-full text-center">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check size={40} strokeWidth={3} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">Onboarding Complete</h1>
          <p className="text-slate-500 text-base mb-8">The vendor has been successfully boarded to this job and can begin work immediately.</p>
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-8">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Job Reference</p>
            <p className="font-mono text-2xl text-brand-600 font-black tracking-wider truncate">
              #{jobId.slice(-8).toUpperCase()}
            </p>
          </div>
          <Button className="w-full h-12 rounded-xl text-[15px] font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-lg" onClick={() => router.push('/jobs')}>
            Back to Jobs Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 min-h-[80vh] flex flex-col">
      <button 
        onClick={() => flow === 'selection' ? router.push('/jobs') : setFlow('selection')} 
        className="inline-flex w-fit items-center text-sm font-bold text-slate-400 hover:text-slate-900 transition-colors mb-8"
      >
        <ArrowLeft size={16} strokeWidth={3} className="rtl:rotate-180 me-2" /> Back
      </button>

      <div className="mb-10 text-center sm:text-left">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-3">
          Vendor Registration
        </h1>
        <p className="text-base text-slate-500 max-w-lg mx-auto sm:mx-0 leading-relaxed">
          Select how you want to onboard the external technician for {jobDetails ? (
            <><strong className="text-slate-800 font-semibold">{jobDetails.type}</strong> at <strong className="text-slate-800 font-semibold">{jobDetails.outlet}</strong></>
          ) : (
            <>Job <strong className="text-slate-800 font-semibold">#{jobId.slice(-8).toUpperCase()}</strong></>
          )}.
        </p>
      </div>

      {flow === 'selection' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in mt-4">
          <div 
            onClick={() => setFlow('qr')}
            className="group bg-white rounded-3xl p-8 border-2 border-slate-100 shadow-sm hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/10 transition-all cursor-pointer flex flex-col items-center text-center relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 bg-purple-500 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl">
              Recommended
            </div>
            <div className="w-20 h-20 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-purple-100 transition-all duration-300">
              <QrCode size={40} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Vendor&apos;s Device</h2>
            <p className="text-sm text-slate-500 mb-6 px-4">Generate a secure QR code for the vendor to scan and fill out details on their own phone.</p>
            <div className="mt-auto w-full flex items-center justify-center text-purple-600 font-semibold text-sm group-hover:gap-2 transition-all">
              Show QR Code <ChevronRight size={16} className="rtl:rotate-180 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>

          <div 
            onClick={() => setFlow('manual')}
            className="group bg-white rounded-3xl p-8 border-2 border-slate-100 shadow-sm hover:border-brand-500 hover:shadow-xl hover:shadow-brand-500/10 transition-all cursor-pointer flex flex-col items-center text-center"
          >
            <div className="w-20 h-20 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-brand-100 transition-all duration-300">
              <ClipboardList size={40} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">This Device</h2>
            <p className="text-sm text-slate-500 mb-6 px-4">Hand this device to the vendor so they can manually register their details right now.</p>
            <div className="mt-auto w-full flex items-center justify-center text-brand-600 font-semibold text-sm group-hover:gap-2 transition-all">
              Start Manual Entry <ChevronRight size={16} className="rtl:rotate-180 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        </div>
      )}

      {flow === 'qr' && (
        <div className="bg-white rounded-3xl p-10 shadow-xl shadow-purple-900/5 border border-purple-100 text-center animate-slide-up flex-1 flex flex-col justify-center items-center">
          <div className="w-16 h-16 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mb-6 ring-8 ring-purple-50">
            <QrCode size={32} />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-3 tracking-tight">Scan to Register</h2>
          <p className="text-base text-slate-500 mb-10 max-w-xs mx-auto">Ask the vendor to open their camera app and scan this secure code to begin.</p>
          
          {token ? (
            <div className="inline-block bg-white p-8 rounded-[2rem] border-4 border-slate-900 shadow-2xl">
               <QRCodeSVG
                 value={`${typeof window !== 'undefined' ? window.location.origin : ''}/vendor-portal/${token}`}
                 size={280}
                 level="H"
                 includeMargin={false}
               />
            </div>
          ) : (
            <div className="bg-red-50 text-red-500 p-6 rounded-2xl border border-red-100 max-w-sm w-full">
              <AlertCircle className="mx-auto mb-3" size={32} />
              <p className="font-medium">No valid onboarding token found for this job. It may have expired or not been generated correctly.</p>
            </div>
          )}

          <div className="mt-12 w-full max-w-xs">
            <Button className="w-full h-14 rounded-xl font-bold text-base bg-slate-900 hover:bg-slate-800 text-white shadow-lg" onClick={() => router.push('/jobs')}>
              I&apos;m Done Here
            </Button>
          </div>
        </div>
      )}

      {flow === 'manual' && (
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-brand-900/5 border border-slate-100 relative overflow-hidden animate-slide-up flex-1">
          {/* Subtle background glow */}
          <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-brand-50 to-transparent pointer-events-none" />
          
          {/* Premium Progress Indicator */}
          <div className="flex items-center justify-between mb-12 relative px-4 z-10 max-w-sm mx-auto pt-4">
            {/* Background Line */}
            <div className="absolute top-6 start-12 end-12 h-1.5 bg-slate-100 rounded-full -z-10" />
            {/* Active Line */}
            <div 
              className="absolute top-6 start-12 h-1.5 bg-brand-500 rounded-full -z-10 transition-all duration-700 ease-in-out" 
              style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
            />
            
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex flex-col items-center gap-3 bg-transparent px-2 group">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base transition-all duration-500 ${
                  step > s ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30' : 
                  step === s ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/40 scale-110 ring-4 ring-brand-100' : 
                  'bg-white text-slate-400 border-2 border-slate-200'
                }`}>
                  {step > s ? <Check size={20} strokeWidth={3} /> : s}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${step >= s ? 'text-brand-700' : 'text-slate-400'}`}>
                  {s === 1 ? 'ID Scan' : s === 2 ? 'Details' : 'Selfie'}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="relative z-10 max-w-md mx-auto">
            {step === 1 && (
              <div className="space-y-6 animate-fade-in text-center">
                <div className="mb-8">
                  <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Scan ID Card</h3>
                  <p className="text-slate-500 text-sm">Upload a photo of your national ID or driver&apos;s license. We will automatically extract your details.</p>
                </div>
                
                {ocrError && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 text-sm font-medium mb-6 flex items-center justify-center gap-2">
                    <AlertCircle size={16} /> {ocrError}
                  </div>
                )}
                
                <div className="border-2 border-dashed border-slate-300 rounded-3xl p-10 bg-slate-50 hover:bg-slate-100 hover:border-brand-400 transition-all text-center relative group cursor-pointer">
                  {idPhotoBase64 ? (
                    <div className="space-y-4">
                      <div className="w-24 h-24 mx-auto rounded-2xl overflow-hidden border-4 border-white shadow-lg relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={idPhotoBase64} alt="ID Preview" className="w-full h-full object-cover" />
                        {isOcrProcessing && (
                          <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center backdrop-blur-sm">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        {isOcrProcessing ? 'Analyzing Document...' : 'Document Captured'}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center text-brand-500 mb-4 group-hover:scale-110 transition-transform">
                        <Camera size={28} />
                      </div>
                      <p className="text-slate-600 font-semibold mb-1">Tap to scan document</p>
                      <p className="text-slate-400 text-xs">JPEG, PNG up to 10MB</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleIdUpload}
                    disabled={isOcrProcessing}
                  />
                </div>
                
                <div className="pt-6">
                  <button 
                    type="button" 
                    onClick={() => setStep(2)}
                    className="text-brand-600 text-sm font-bold hover:text-brand-700 underline underline-offset-4"
                  >
                    Skip & Enter Manually
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6 animate-fade-in">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Confirm Details</h3>
                  <p className="text-slate-500 text-sm">Please verify your information below.</p>
                </div>
                
                <div className="space-y-5 bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">Full Name</Label>
                    <Input {...register('name')} placeholder="e.g. John Doe" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                    {errors.name && <p className="text-xs text-red-500 ms-1 mt-1 font-medium">{errors.name.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">Phone Number</Label>
                      <Input {...register('phone')} placeholder="+1 234 567 8900" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                      {errors.phone && <p className="text-xs text-red-500 ms-1 mt-1 font-medium">{errors.phone.message}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">ID Number</Label>
                      <Input {...register('idNumber')} placeholder="ID / Passport No." className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                      {errors.idNumber && <p className="text-xs text-red-500 ms-1 mt-1 font-medium">{errors.idNumber.message}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">Company (Optional)</Label>
                      <Input {...register('companyName')} placeholder="Company Name" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">Specialization</Label>
                      <Input {...register('workSpecialization')} placeholder="e.g. Electrical" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                      {errors.workSpecialization && <p className="text-xs text-red-500 ms-1 mt-1 font-medium">{errors.workSpecialization.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 ms-1">Address</Label>
                    <Input {...register('address')} placeholder="Full Address" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-slate-900 shadow-sm focus:ring-2 focus:ring-brand-500/20" />
                    {errors.address && <p className="text-xs text-red-500 ms-1 mt-1 font-medium">{errors.address.message}</p>}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1 h-12 rounded-xl font-bold border-slate-200 hover:bg-slate-50 shadow-sm" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button type="button" className="flex-[2] h-12 rounded-xl font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-600/20" onClick={() => setStep(3)}>
                    Continue <ChevronRight size={18} className="ms-1 rtl:rotate-180" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6 animate-fade-in text-center">
                <div className="mb-8">
                  <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Take a Selfie</h3>
                  <p className="text-slate-500 text-sm">Please take a clear photo of your face for identity verification.</p>
                </div>
                
                <div className="border-2 border-dashed border-slate-300 rounded-3xl p-10 bg-slate-50 hover:bg-slate-100 hover:border-brand-400 transition-all text-center relative group cursor-pointer mb-8">
                  {selfieBase64 ? (
                    <div className="space-y-4">
                      <div className="w-32 h-32 mx-auto rounded-full overflow-hidden border-4 border-white shadow-xl relative group-hover:scale-105 transition-transform">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={selfieBase64} alt="Selfie" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="text-white" size={24} />
                        </div>
                      </div>
                      <p className="text-sm font-bold text-brand-600 group-hover:text-brand-700">Tap to retake</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="w-20 h-20 bg-white rounded-full shadow-md flex items-center justify-center text-brand-500 mb-4 group-hover:scale-110 transition-transform">
                        <Camera size={36} />
                      </div>
                      <p className="text-slate-700 font-bold mb-1 text-lg">Tap to open camera</p>
                      <p className="text-slate-400 text-sm">Ensure good lighting</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="user"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleSelfieUpload}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" className="flex-1 h-14 rounded-xl font-bold border-slate-200 hover:bg-slate-50 shadow-sm text-base" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting || !selfieBase64} 
                    className="flex-[2] h-14 rounded-xl font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xl text-base disabled:opacity-50 disabled:shadow-none transition-all"
                  >
                    {isSubmitting ? (
                      <><Loader2 className="w-5 h-5 animate-spin me-2" /> Registering...</>
                    ) : (
                      <>Complete Registration <CheckCircle size={20} className="ms-2" /></>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
