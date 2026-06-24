'use client';

import { useState, useEffect, use } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalTechnicianSchema } from '@/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckCircle, Camera, AlertCircle, Loader2, ArrowLeft, QrCode, ClipboardList, Trash2, ChevronRight } from 'lucide-react';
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

export default function ManualOnboardPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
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
        <div className="bg-white shadow-sm p-8 rounded-xl border border-slate-200 max-w-sm w-full text-center">
          <CheckCircle className="mx-auto text-brand-500 mb-6" size={64} />
          <h1 className="text-2xl font-bold text-slate-900 mb-3">Onboarding Complete</h1>
          <p className="text-slate-600 text-base mb-6">The vendor has been successfully boarded to this job.</p>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 overflow-hidden">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Job Reference</p>
            <p className="font-mono text-2xl text-brand-600 font-bold tracking-wider truncate">
              #{jobId.slice(-8).toUpperCase()}
            </p>
          </div>
          <Button className="w-full mt-6 h-12 text-[15px] font-bold" onClick={() => router.push('/external-techs')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <button 
        onClick={() => flow === 'selection' ? router.back() : setFlow('selection')} 
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
      >
        <ArrowLeft size={16} strokeWidth={2} className="rtl:rotate-180 me-1.5" /> Back
      </button>

      <div className="mb-10">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Vendor Onboarding
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Select an onboarding method for {jobDetails ? (
            <><span className="font-medium text-slate-700">{jobDetails.type}</span> at <span className="font-medium text-slate-700">{jobDetails.outlet}</span></>
          ) : (
            <>Job <span className="font-medium text-slate-700">{jobId.split('-')[0].toUpperCase()}</span></>
          )}.
        </p>
      </div>

      {flow === 'selection' && (
        <div className="flex flex-col gap-4 animate-fade-in">
          <div 
            onClick={() => setFlow('qr')}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-purple-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-5 group"
          >
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-purple-100 group-hover:scale-105 transition-all">
              <QrCode size={24} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
                Show QR Code
                <span className="text-[10px] uppercase tracking-widest font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Recommended</span>
              </h2>
              <p className="text-sm text-slate-500 truncate">Technician scans this to securely self-onboard.</p>
            </div>
            <div className="shrink-0 text-slate-300 group-hover:text-purple-600 transition-colors">
              <ChevronRight className="rtl:rotate-180" size={20} />
            </div>
          </div>

          <div 
            onClick={() => setFlow('manual')}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-brand-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-5 group"
          >
            <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-brand-100 group-hover:scale-105 transition-all">
              <ClipboardList size={24} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-slate-900 mb-1">Manual Onboard</h2>
              <p className="text-sm text-slate-500 truncate">Enter their details yourself using your device.</p>
            </div>
            <div className="shrink-0 text-slate-300 group-hover:text-brand-600 transition-colors">
              <ChevronRight className="rtl:rotate-180" size={20} />
            </div>
          </div>
        </div>
      )}

      {flow === 'qr' && (
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 text-center animate-slide-up">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">Scan to Onboard</h2>
          <p className="text-sm text-slate-500 mb-8">Ask the vendor to scan this code with their phone camera.</p>
          
          {token ? (
            <div className="inline-block bg-white p-6 rounded-3xl border-2 border-dashed border-purple-200">
               <QRCodeSVG
                 value={`${typeof window !== 'undefined' ? window.location.origin : ''}/vendor-portal/${token}`}
                 size={240}
                 level="H"
                 includeMargin={false}
               />
            </div>
          ) : (
            <div className="bg-red-50 text-red-500 p-4 rounded-xl border border-red-100">
              <AlertCircle className="mx-auto mb-2" size={24} />
              <p>No valid token found for this job.</p>
            </div>
          )}

          <div className="mt-8">
            <Button variant="outline" className="w-full h-12" onClick={() => router.push('/external-techs')}>
              Done
            </Button>
          </div>
        </div>
      )}

      {flow === 'manual' && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-brand-50/30 to-transparent pointer-events-none" />
          
          {/* Premium Progress Indicator */}
          <div className="flex items-center justify-between mb-12 relative px-4 z-10">
            {/* Background Line */}
            <div className="absolute top-5 start-10 end-10 h-1 bg-slate-100 rounded-full -z-10" />
            {/* Active Line (fills up based on step) */}
            <div 
              className="absolute top-5 start-10 h-1 bg-brand-500 rounded-full -z-10 transition-all duration-500" 
              style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
            />
            
            <div className="flex flex-col items-center gap-3 bg-white px-2">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-[15px] transition-all duration-300 ${step >= 1 ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30 scale-110' : 'bg-slate-100 text-slate-400'}`}>1</div>
              <span className={`text-xs font-bold uppercase tracking-wider ${step >= 1 ? 'text-brand-700' : 'text-slate-400'}`}>ID Scan</span>
            </div>
            
            <div className="flex flex-col items-center gap-3 bg-white px-2">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-[15px] transition-all duration-300 ${step >= 2 ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30 scale-110' : 'bg-slate-100 text-slate-400'}`}>2</div>
              <span className={`text-xs font-bold uppercase tracking-wider ${step >= 2 ? 'text-brand-700' : 'text-slate-400'}`}>Details</span>
            </div>
            
            <div className="flex flex-col items-center gap-3 bg-white px-2">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-[15px] transition-all duration-300 ${step >= 3 ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30 scale-110' : 'bg-slate-100 text-slate-400'}`}>3</div>
              <span className={`text-xs font-bold uppercase tracking-wider ${step >= 3 ? 'text-brand-700' : 'text-slate-400'}`}>Selfie</span>
            </div>
          </div>

          {step === 1 && (
            <div className="animate-slide-up space-y-6">
              <div className="text-center mb-8">
                <h2 className="text-xl font-bold text-slate-900">Scan ID Card</h2>
                <p className="text-slate-500 mt-2">Upload or capture a photo of the vendor&apos;s Govt. ID card.</p>
              </div>

              {idPhotoBase64 ? (
                <div className="relative border-4 border-slate-100 rounded-3xl overflow-hidden aspect-[4/3] bg-slate-900 group shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={idPhotoBase64} alt="ID Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="destructive" className="h-12 px-6 rounded-xl font-bold" onClick={() => setIdPhotoBase64(null)}>
                      <Trash2 size={18} className="me-2" /> Retake Photo
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="relative border-2 border-dashed border-brand-500/30 bg-brand-50/50 rounded-3xl p-12 text-center hover:bg-brand-50 hover:border-brand-500/50 transition-colors group">
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={handleIdUpload}
                    disabled={isOcrProcessing}
                  />
                  {isOcrProcessing ? (
                    <div className="flex flex-col items-center text-brand-600">
                      <Loader2 className="animate-spin mb-4" size={48} />
                      <p className="font-bold text-xl tracking-tight">Processing ID...</p>
                      <p className="text-[15px] mt-2 opacity-80 font-medium">Extracting details automatically</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-brand-600 transition-transform group-hover:scale-105">
                      <div className="w-20 h-20 bg-white shadow-md rounded-2xl flex items-center justify-center mb-6">
                        <Camera size={36} className="text-brand-500" />
                      </div>
                      <p className="font-black text-2xl tracking-tight text-slate-800">Tap to Open Camera</p>
                      <p className="text-[15px] mt-2 text-slate-500 font-medium">Aadhaar, PAN, or Driving License</p>
                    </div>
                  )}
                </div>
              )}

              <div className="text-center">
                <Button variant="ghost" className="text-slate-500 underline" onClick={() => setStep(2)}>
                  Skip and enter details manually
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <form className="animate-slide-up space-y-8 relative z-10">
              <div className="mb-6 text-center">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Enter Details</h2>
                <p className="text-slate-500 mt-2 font-medium">Please provide the vendor&apos;s information.</p>
              </div>

              {ocrError && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-2xl text-[15px] font-medium flex gap-3 items-start shadow-sm">
                  <AlertCircle size={20} className="shrink-0 mt-0.5 text-red-500" />
                  <p>{ocrError}</p>
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Full Name *</label>
                  <Input className="h-14 rounded-2xl bg-slate-50/80 border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 text-base font-medium text-slate-800 shadow-sm transition-all px-4 placeholder:text-slate-400" {...register('name')} placeholder="Vendor Name" />
                  {errors.name && <p className="text-xs font-semibold text-red-500 mt-1.5">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Phone Number *</label>
                  <Input className="h-14 rounded-2xl bg-slate-50/80 border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 text-base font-medium text-slate-800 shadow-sm transition-all px-4 placeholder:text-slate-400" type="tel" {...register('phone')} placeholder="10-digit mobile number" />
                  {errors.phone && <p className="text-xs font-semibold text-red-500 mt-1.5">{errors.phone.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Company Name</label>
                  <Input className="h-14 rounded-2xl bg-slate-50/80 border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 text-base font-medium text-slate-800 shadow-sm transition-all px-4 placeholder:text-slate-400" {...register('companyName')} placeholder="e.g. Acme Services Ltd" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">ID Number (Optional)</label>
                  <Input className="h-14 rounded-2xl bg-slate-50/80 border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 text-base font-medium text-slate-800 uppercase shadow-sm transition-all px-4 placeholder:text-slate-400 placeholder:normal-case font-mono tracking-wider" {...register('idNumber')} placeholder="e.g. AADH-XXXX" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Full Address</label>
                  <textarea 
                    className="flex min-h-[120px] w-full rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none text-base font-medium text-slate-800 shadow-sm transition-all px-4 py-4 placeholder:text-slate-400 resize-y"
                    {...register('address')} 
                    placeholder="Street, City, Pincode"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Work Specialization</label>
                  <Input className="h-14 rounded-2xl bg-slate-50/80 border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-brand-400 focus:ring-[3px] focus:ring-brand-500/10 text-base font-medium text-slate-800 shadow-sm transition-all px-4 placeholder:text-slate-400" {...register('workSpecialization')} placeholder="e.g. Electrician, Carpenter" />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                 <Button type="button" variant="outline" className="h-14 px-8 rounded-2xl font-bold border-slate-200 text-slate-600 hover:bg-slate-50" onClick={() => setStep(1)}>
                   Back
                 </Button>
                 <Button type="button" className="flex-1 h-14 rounded-2xl font-bold text-[15px] bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all" onClick={() => setStep(3)}>
                   Continue to Capture Selfie
                 </Button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="animate-slide-up space-y-6 text-center relative z-10">
              <div className="mb-10 text-center">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Capture Selfie</h2>
                <p className="text-slate-500 mt-2 font-medium">Take a photo of the vendor for security verification.</p>
              </div>

              <div className="relative w-64 h-64 mx-auto border-[6px] border-white outline outline-4 outline-slate-100 rounded-full overflow-hidden flex items-center justify-center bg-slate-50 hover:outline-brand-200 hover:bg-brand-50 transition-all cursor-pointer group shadow-xl">
                {selfieBase64 ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selfieBase64} alt="Selfie Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                      <Camera size={32} className="mb-2" />
                      <span className="font-bold text-[15px]">Retake Photo</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-slate-400 group-hover:text-brand-600 transition-all group-hover:scale-105">
                    <Camera size={56} className="mx-auto mb-3 text-slate-300 group-hover:text-brand-500 transition-colors" />
                    <span className="font-black tracking-tight text-slate-700 group-hover:text-brand-700 text-lg">Capture Face</span>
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

              <div className="flex gap-4 pt-10">
                <Button type="button" variant="outline" className="h-14 px-8 rounded-2xl font-bold border-slate-200 text-slate-600 hover:bg-slate-50" onClick={() => setStep(2)}>
                   Back
                </Button>
                <Button 
                  type="button" 
                  className="flex-1 h-14 rounded-2xl font-bold text-[15px] gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0" 
                  disabled={isSubmitting || !selfieBase64} 
                  onClick={handleSubmit(onSubmit)}
                >
                  {isSubmitting ? 'Onboarding Vendor...' : <><CheckCircle size={18} /> Finish Onboarding</>}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
