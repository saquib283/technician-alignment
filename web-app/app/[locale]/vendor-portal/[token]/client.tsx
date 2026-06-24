'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname, useRouter } from '@/i18n/routing';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalTechnicianSchema } from '@/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { JobState } from '@prisma/client';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { 
  MapPin, Phone, Briefcase, CheckCircle2, Clock, 
  Map, Wrench, Camera, Loader2, ArrowRight, ShieldCheck, KeyRound,
  AlertCircle, Copy, Trash2, UploadCloud, Plus, Volume2, Square
} from 'lucide-react';
import { submitOnboardingAction } from '@/actions/onboard';
import { updateExternalJobStateAction, submitExternalTaskItemAction, skipExternalTaskItemAction, getExternalJobAction, uploadExternalInvoiceAction, resendExternalOtpAction, recordExternalPaymentAction, translateExternalJobDetailsAction } from '@/actions/external';
import { summarizeSpeechAction } from '@/actions/ai';
import { Languages, Sparkles, Mic } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type OnboardForm = z.infer<typeof ExternalTechnicianSchema>;

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export function VendorPortalClient({ token, initialRecord }: { token: string; initialRecord: any }) {
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const tToast = useTranslations('Toasts');
  const t = useTranslations('VendorPortal');

  // Translation State
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<Record<string, string>>({});

  // Unified State
  const [record, setRecord] = useState(initialRecord);
  const [isOnboardingSuccess, setIsOnboardingSuccess] = useState(false);
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);

  useEffect(() => {
    if (!record?.job?.id) return;
    const cacheKey = `translation_${record.job.id}_${locale}`;
    const cached = sessionStorage.getItem(cacheKey);
    
    if (cached) {
      try {
        setTranslatedContent(JSON.parse(cached));
      } catch (e) {}
    } else if (locale !== 'en' && Object.keys(translatedContent).length === 0 && !isTranslating) {
      // Auto-translate if not en and no cache
      handleAITranslate(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, record?.job?.id]);
  
  // Onboarding Wizard State
  const [onboardStep, setOnboardStep] = useState(1);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idPhotoBase64, setIdPhotoBase64] = useState<string | null>(null);
  const [selfieBase64, setSelfieBase64] = useState<string | null>(null);
  
  // Invoice Upload State
  const [isUploadingInvoice, setIsUploadingInvoice] = useState(false);
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [invoiceDescription, setInvoiceDescription] = useState('');
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [invoiceType, setInvoiceType] = useState('VendorInvoice');

  const documentTypeLabels: Record<string, string> = {
    VendorInvoice: 'Vendor Invoice',
    MaterialInvoice: 'Material Receipt',
    WorkCompletionBill: 'Work Completion Bill',
    ExpenseReceipt: 'Expense Receipt',
    Other: 'Other Document'
  };

  const paymentMethodLabels: Record<string, string> = {
    Cash: 'Cash',
    UPI: 'UPI',
    Card: 'Card',
    BankTransfer: 'Bank Transfer'
  };

  // Active Job Portal State
  const [isUpdating, setIsUpdating] = useState(false);
  const [uploadingItem, setUploadingItem] = useState<string | null>(null);
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [showStartOtpDialog, setShowStartOtpDialog] = useState(false);
  const [startOtpInput, setStartOtpInput] = useState('');
  const [startOtpError, setStartOtpError] = useState('');
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  
  // Payment State
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showBillingStep, setShowBillingStep] = useState(false);
  const [billingCurrentStep, setBillingCurrentStep] = useState<'invoice' | 'payment'>('invoice');
  const [invoicePreviewUrl, setInvoicePreviewUrl] = useState<string | null>(null);
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  
  // Skip Task State
  const [skipTaskId, setSkipTaskId] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState('');
  const [skipReasonEnglish, setSkipReasonEnglish] = useState<string | null>(null);
  const [skipProofBase64, setSkipProofBase64] = useState<string | null>(null);
  const [isSkippingTask, setIsSkippingTask] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const recognitionRef = useRef<any>(null);

  // TTS State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<string | null>(null);

  const handleSpeak = (id: string, text: string) => {
    // If currently playing the same one, stop it
    if (speakingId === id) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setSpeakingId(null);
      return;
    }

    // Stop anything currently playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setSpeakingId(null);

    setIsGeneratingAudio(id);

    // Direct streaming from the Next.js API route avoids all Blob, base64, and CSP issues
    const url = `/api/tts?text=${encodeURIComponent(text)}`;
    const audio = new Audio(url);
    audioRef.current = audio;

    // Remove the loading spinner as soon as the audio starts streaming and is ready to play
    audio.oncanplay = () => {
      setIsGeneratingAudio(null);
    };

    audio.onended = () => {
      setSpeakingId(null);
      audioRef.current = null;
      setIsGeneratingAudio(null);
    };

    setSpeakingId(id);

    // Handle the play promise to prevent unhandledrejection
    audio.play().catch(e => {
      console.error('Audio playback error:', e);
      toast.error('Could not play audio. Ensure volume is up.');
      setSpeakingId(null);
      audioRef.current = null;
      setIsGeneratingAudio(null);
    });
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    
    let langCode = 'en-US';
    if (locale === 'hi') langCode = 'hi-IN';
    else if (locale === 'ur') langCode = 'ur-PK';
    else if (locale === 'es') langCode = 'es-ES';
    
    recognition.lang = langCode;

    let finalTranscript = '';
    
    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event: any) => {
      finalTranscript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      setSkipReason(finalTranscript);
      setSkipReasonEnglish(null); // Clear english summary if they speak new text
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition event:', event.error);
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone permissions in your browser settings (URL bar icon).');
      } else {
        toast.error('Speech recognition failed. Please type your reason instead.');
      }
      setIsListening(false);
    };

    recognition.onend = async () => {
      setIsListening(false);
      if (finalTranscript.trim()) {
         setIsSummarizing(true);
         try {
             let langName = 'English';
             if (locale === 'hi') langName = 'Hindi';
             else if (locale === 'ur') langName = 'Urdu';
             else if (locale === 'es') langName = 'Spanish';
             
             const data = await summarizeSpeechAction(finalTranscript, langName);
            setSkipReason(data.localizedSummary);
            setSkipReasonEnglish(data.englishSummary);
            toast.success('Speech transcribed and summarized!');
         } catch(e) {
            console.error(e);
            toast.error('Failed to summarize speech.');
         } finally {
            setIsSummarizing(false);
         }
      }
    };

    recognition.start();
  };
  
  useEffect(() => {
    if (record.job.state === 'AwaitingConfirmation') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [record.job.state]);



  const { register, handleSubmit, setValue, watch, trigger, formState: { errors } } = useForm<OnboardForm>({
    resolver: zodResolver(ExternalTechnicianSchema),
    defaultValues: {
      idType: 'Aadhaar',
      companyName: initialRecord.job.vendor ? initialRecord.job.vendor.name : ''
    }
  });

  const selectedIdType = watch('idType');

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
        headers: { 'x-onboard-token': token },
        body: formData,
      });

      if (!res.ok) {
        let errorMessage = 'OCR Failed';
        try {
          const errData = await res.json();
          errorMessage = errData.error?.message || errData.error || errorMessage;
        } catch (e) {}
        throw new Error(errorMessage);
      }

      const data = await res.json();
      
      // Do not prefill if OCR returned an error or low confidence
      if (data.name && !data.error) setValue('name', data.name);
      if (data.idNumber && !data.error) setValue('idNumber', data.idNumber);
      if (data.address && !data.error) setValue('address', data.address);
      
      setOnboardStep(2);
    } catch (err) {
      console.error(err);
      setOcrError('Auto-fill failed — please enter your details manually');
      setOnboardStep(2);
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
      toast.error(tToast('capturePhotoFailed'));
    }
  };

  const onOnboardingSubmit = async (data: OnboardForm) => {
    if (!idPhotoBase64) {
      toast.error('Government ID upload is mandatory');
      return;
    }
    if (!selfieBase64) {
      toast.error('Selfie upload is mandatory');
      return;
    }
    if (!data.workSpecialization) {
      toast.error('Specialization is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitOnboardingAction(token, {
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
        if (res.credentials) setCredentials(res.credentials);
        setIsOnboardingSuccess(true);
      } else {
        toast.error(tToast('submitFailed'));
      }
    } catch (err) {
      console.error(err);
      toast.error(tToast('errorOccurred'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTransitionToWorkPortal = async () => {
    setIsUpdating(true);
    // Refresh local record details to transition to active job panel
    const res = await getExternalJobAction(token);
    if (res.success && res.record) {
      setRecord(res.record);
      setIsOnboardingSuccess(false);
    } else {
      router.refresh();
      setIsOnboardingSuccess(false);
    }
    setIsUpdating(false);
  };

  // Active Job Portal Handlers
  const handleStateAdvance = async (newState: JobState, otp?: string) => {
    setIsUpdating(true);
    const res = await updateExternalJobStateAction(token, newState, otp);
    if (res.success) {
      toast.success(tToast('statusUpdated'));
      // Refresh local record state
      const updatedRecord = await getExternalJobAction(token);
      if (updatedRecord.success && updatedRecord.record) {
        setRecord(updatedRecord.record);
      }
    } else {
      toast.error(tToast('statusUpdateFailed'));
    }
    setIsUpdating(false);
  };

  const handleCompletionOtpSubmit = async () => {
    setIsUpdating(true);
    setOtpError('');
    
    const res = await updateExternalJobStateAction(token, 'Completed', otpInput);
    if (res.success) {
      toast.success('Job completed successfully!');
      setShowOtpDialog(false);
      // Re-fetch to update state
      const fresh = await getExternalJobAction(token);
      if (fresh.success) setRecord(fresh.record);
    } else {
      setOtpError(res.error || 'Invalid completion code. Please verify with the outlet manager.');
    }
    
    setIsUpdating(false);
  };

  const handleStartJobSubmit = async () => {
    setIsUpdating(true);
    setStartOtpError('');
    
    const res = await updateExternalJobStateAction(token, 'InProgress', startOtpInput);
    if (res.success) {
      toast.success('Work started successfully!');
      setShowStartOtpDialog(false);
      const fresh = await getExternalJobAction(token);
      if (fresh.success) setRecord(fresh.record);
    } else {
      setStartOtpError(res.error || 'Invalid Start OTP. Please check with the outlet manager.');
    }
    
    setIsUpdating(false);
  };

  const handleSkipTaskSubmit = async () => {
    if (!skipTaskId || !skipReason.trim() || !skipProofBase64) {
      toast.error('Both reason and photographic proof are required');
      return;
    }
    
    setIsSkippingTask(true);
    // We pass skipReasonEnglish if it was generated by AI, otherwise just the raw skipReason.
    // The backend will handle translating the raw skipReason if skipReasonEnglish is not provided.
    const res = await skipExternalTaskItemAction(token, skipTaskId, skipReason, skipProofBase64, skipReasonEnglish);
    
    if (res.success) {
      toast.success('Task marked as cannot be completed.');
      setSkipTaskId(null);
      setSkipReason('');
      setSkipProofBase64(null);
      const updatedRecord = await getExternalJobAction(token);
      if (updatedRecord.success && updatedRecord.record) {
        setRecord(updatedRecord.record);
      }
    } else {
      toast.error(res.error || 'Failed to skip task');
    }
    setIsSkippingTask(false);
  };

  const handleResendOtp = async () => {
    setIsResendingOtp(true);
    setOtpError('');
    
    const res = await resendExternalOtpAction(token);
    if (res.success) {
      toast.success('A new OTP has been sent to the outlet manager');
      setResendCooldown(30);
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      toast.error(res.error || 'Failed to resend OTP.');
    }
    
    setIsResendingOtp(false);
  };

  const handleLanguageSwitch = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale });
  };

  const handleAITranslate = async (isAuto = false) => {
    if (!record?.job) return;
    setIsTranslating(true);
    if (!isAuto) toast.info('Translating job details...', { icon: '✨' });
    
    const contentToTranslate: Record<string, string> = {
      'job_title': record.job.jobType?.name || '',
      'job_desc': record.job.description || '',
      'outlet_name': record.job.outlet?.name || '',
      'outlet_address': record.job.outlet?.address || '',
    };
    
    if (record.job.tasks) {
      record.job.tasks.forEach((t: any) => {
        contentToTranslate[`task_${t.id}_title`] = t.title;
        if (t.description) {
          contentToTranslate[`task_${t.id}_desc`] = t.description;
        }
      });
    }

    const res = await translateExternalJobDetailsAction(contentToTranslate, locale);
    if (res.success && res.translated) {
      setTranslatedContent(res.translated);
      sessionStorage.setItem(`translation_${record.job.id}_${locale}`, JSON.stringify(res.translated));
      if (!isAuto) toast.success('Translation complete!');
    } else {
      if (!isAuto) toast.error('Translation failed. Please try again.');
    }
    setIsTranslating(false);
  };

  const handleInvoiceUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceFile) return toast.error('Please select an invoice file');
    
    const finalAmount = record.job?.payment ? record.job.payment.amount : parseFloat(invoiceAmount);
    if (!finalAmount || isNaN(finalAmount) || finalAmount <= 0) {
      return toast.error('Please enter a valid amount greater than 0');
    }
    
    setIsUploadingInvoice(true);
    try {
      const formData = new FormData();
      formData.append('file', invoiceFile);
      formData.append('type', invoiceType);
      formData.append('amount', finalAmount.toString());
      if (invoiceDescription) formData.append('description', invoiceDescription);
      
      const res = await uploadExternalInvoiceAction(token, formData);
      if (res.success) {
        toast.success('Invoice uploaded successfully');
        setInvoiceFile(null);
        setInvoicePreviewUrl(null);
        setInvoiceAmount('');
        setInvoiceDescription('');
        const updatedRecord = await getExternalJobAction(token);
        if (updatedRecord.success && updatedRecord.record) {
          setRecord(updatedRecord.record);
        }
        setShowInvoiceForm(false);
      } else {
        toast.error(res.error || 'Failed to upload invoice');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsUploadingInvoice(false);
    }
  };

  const handlePaymentRecord = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsRecordingPayment(true);
    try {
      const formData = new FormData(e.currentTarget);
      const res = await recordExternalPaymentAction(token, formData);
      if (res.success) {
        toast.success('Payment recorded successfully');
        setShowPaymentForm(false);
        const updatedRecord = await getExternalJobAction(token);
        if (updatedRecord.success && updatedRecord.record) {
          setRecord(updatedRecord.record);
        }
      } else {
        toast.error(res.error || 'Failed to record payment');
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const handleTaskComplete = async (taskItemId: string) => {
    setUploadingItem(taskItemId);
    try {
      const res = await submitExternalTaskItemAction(token, taskItemId);
      if (res.success) {
        toast.success(tToast('itemVerified', { fallback: 'Item verified' }));
        // Refresh local record state
        const updatedRecord = await getExternalJobAction(token);
        if (updatedRecord.success && updatedRecord.record) {
          setRecord(updatedRecord.record);
        }
      } else {
        toast.error(res.error || tToast('verifyFailed', { fallback: 'Verification failed' }));
      }
    } catch (e) {
      toast.error(tToast('verifyFailed', { fallback: 'Verification failed' }));
    }
    setUploadingItem(null);
  };

  const handlePhotoUpload = async (taskItemId: string, file: File) => {
    setUploadingItem(taskItemId);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64 = reader.result as string;
        const res = await submitExternalTaskItemAction(token, taskItemId, undefined, base64);
        if (res.success) {
          toast.success(tToast('photoVerified'));
          // Refresh local record state
          const updatedRecord = await getExternalJobAction(token);
          if (updatedRecord.success && updatedRecord.record) {
            setRecord(updatedRecord.record);
          }
        } else {
          toast.error(tToast('uploadFailed'));
        }
        setUploadingItem(null);
      };
    } catch (e) {
      toast.error(tToast('processImageFailed'));
      setUploadingItem(null);
    }
  };

  // Determine which screen/view to show
  const showActiveJobPortal = record.used && !isOnboardingSuccess;

  // Onboarding Wizard View
  if (!showActiveJobPortal) {
    if (isOnboardingSuccess) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50 animate-fade-in">
          <div className="bg-white shadow-sm p-8 rounded max-w-sm w-full text-center border border-slate-200">
            <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5 border border-emerald-100 shadow-sm">
              <CheckCircle2 className="text-emerald-600" size={28} strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 mb-2 tracking-tight">You&apos;re All Set!</h1>
            <p className="text-sm text-slate-500 mb-6 font-medium">Your details have been securely verified.</p>
            
            {credentials && (
              <div className="bg-slate-50 border border-slate-200 rounded-md p-5 text-start space-y-4 mb-6">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center gap-2">
                  <KeyRound size={14} className="text-slate-400" /> Your Login Credentials
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between bg-white border border-slate-200 p-3 rounded-md shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">Email / Login ID</p>
                      <p className="text-sm font-medium text-slate-800 font-mono truncate">{credentials.email}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(credentials.email); toast.success(tToast('copied')); }} className="text-slate-400 hover:text-slate-600 shrink-0">
                      <Copy size={16} />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between bg-white border border-slate-200 p-3 rounded-md shadow-sm">
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">Password</p>
                      <p className="text-base font-bold text-slate-800 font-mono tracking-widest">{credentials.password}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(credentials.password); toast.success(tToast('copied')); }} className="text-slate-400 hover:text-slate-600 shrink-0">
                      <Copy size={16} />
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-amber-600 font-medium text-center pt-2 flex items-center justify-center gap-1.5"><AlertCircle size={14} /> Please save these credentials</p>
              </div>
            )}

            <div className="bg-emerald-50 rounded p-3 border border-emerald-100 mb-6 shadow-sm">
              <p className="text-sm font-semibold flex items-center justify-center gap-2 text-emerald-700">
                <ShieldCheck size={18} strokeWidth={2.5} /> Identity Verified
              </p>
            </div>
            <p className="text-xs text-slate-500 mb-6">Proceed to the work site and use your dedicated job portal to track progress.</p>
            
            <Button disabled={isUpdating} onClick={handleTransitionToWorkPortal} className="w-full h-12 text-base font-semibold rounded shadow-sm bg-slate-900 hover:bg-slate-800 text-white cursor-pointer transition-all">
              {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <>Open Job Portal <ArrowRight className="rtl:rotate-180 ms-2" size={18} /></>}
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-50 pb-28">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-20">
          <div className="max-w-xl mx-auto flex flex-col gap-4">
             <div className="flex items-center justify-between">
               <div className="flex items-center gap-2">
                 {/* eslint-disable-next-line @next/next/no-img-element */}
                 <img src="/mysterylogo.png" alt="Mystery Rooms Logo" className="h-12 scale-[1.6] origin-left object-contain" />
               </div>
               {!showActiveJobPortal && (
                 <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                   Step {onboardStep} of 3
                 </div>
               )}
             </div>
             
             {/* Progress Indicator integrated into Header */}
             {!showActiveJobPortal && (
               <div className="flex gap-2">
                 <div className={`h-1 flex-1 rounded-full transition-colors ${onboardStep >= 1 ? 'bg-slate-800' : 'bg-slate-200'}`} />
                 <div className={`h-1 flex-1 rounded-full transition-colors ${onboardStep >= 2 ? 'bg-slate-800' : 'bg-slate-200'}`} />
                 <div className={`h-1 flex-1 rounded-full transition-colors ${onboardStep >= 3 ? 'bg-slate-800' : 'bg-slate-200'}`} />
               </div>
             )}
          </div>
        </div>

        <div className="max-w-xl mx-auto py-8 px-4 relative">

          <div className="bg-white rounded-lg p-6 md:p-8 border border-slate-200">
            {onboardStep === 1 && (
              <div className="animate-slide-up space-y-6">
                <div className="text-center mb-8">
                  <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShieldCheck size={24} />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Verify Your ID</h2>
                  <p className="text-sm text-slate-500 mt-2">Take a photo of your Government ID (Aadhaar, PAN, etc.)</p>
                </div>

                {idPhotoBase64 ? (
                  <div className="relative border-4 border-slate-100 rounded-3xl overflow-hidden aspect-[4/3] bg-slate-900 group shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={idPhotoBase64} alt="ID Preview" className="w-full h-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="destructive" size="sm" onClick={() => setIdPhotoBase64(null)} className="rounded-full shadow-lg">
                        <Trash2 size={16} className="me-2" /> Retake
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="relative border border-dashed border-slate-300 bg-slate-50 rounded-lg p-10 text-center hover:bg-slate-100 transition-colors overflow-hidden group min-h-[250px] flex items-center justify-center">
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment" 
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      onChange={handleIdUpload}
                      disabled={isOcrProcessing}
                    />
                    {isOcrProcessing ? (
                      <div className="flex flex-col items-center text-slate-700 relative z-0">
                        <Loader2 className="animate-spin text-slate-400 mb-4" size={48} />
                        <p className="font-semibold text-base">Extracting Details...</p>
                        <p className="text-sm mt-1 text-slate-500">Please wait</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-slate-500 group-hover:text-slate-700 transition-colors relative z-0">
                        <Camera className="mb-4 text-slate-400" size={48} />
                        <p className="font-semibold text-base text-slate-800">Click to upload ID</p>
                        <p className="text-sm mt-1 text-slate-500">Ensure text is clearly visible</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {onboardStep === 2 && (
              <form className="animate-slide-up space-y-6">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-slate-900">Your Details</h2>
                  <p className="text-slate-500 mt-2">Please confirm your information.</p>
                </div>

                {ocrError && (
                  <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm flex gap-3 items-start mb-6">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <p>{ocrError}</p>
                  </div>
                )}

                <div className="space-y-5">
                  <div className="flex flex-col gap-2">
                    <label className="block text-sm font-medium text-slate-700">Full Name *</label>
                    <Input className="h-11 text-base bg-white border-slate-300 rounded-md shadow-sm" {...register('name')} placeholder="Your Name" />
                    {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="block text-sm font-medium text-slate-700">Phone Number *</label>
                    <Input className="h-11 text-base bg-white border-slate-300 rounded-md shadow-sm" type="tel" {...register('phone')} placeholder="Mobile Number" />
                    {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
                  </div>

                  {record.job.vendor ? (
                    <div className="flex flex-col gap-2">
                      <label className="block text-sm font-medium text-slate-700">Associated Vendor</label>
                      <div className="h-11 px-3 bg-slate-50 border border-slate-200 rounded-md flex items-center text-slate-500 cursor-not-allowed">
                        <Briefcase size={16} className="mr-2 opacity-50" />
                        <span className="text-base font-medium">{record.job.vendor.name}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <label className="block text-sm font-medium text-slate-700">Company Name / Contractor (Optional)</label>
                      <Input className="h-11 text-base bg-white border-slate-300 rounded-md shadow-sm" {...register('companyName')} placeholder="e.g. Acme Services" />
                      {errors.companyName && <p className="text-xs text-red-500 mt-1">{errors.companyName.message}</p>}
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <label className="block text-sm font-medium text-slate-700">Identity Verification *</label>
                    <div className="flex bg-slate-100 p-1 rounded-md mb-2">
                      <button 
                        type="button"
                        onClick={() => setValue('idType', 'Aadhaar')}
                        className={`flex-1 py-1.5 text-sm font-medium rounded transition-all ${selectedIdType === 'Aadhaar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        Aadhaar Card
                      </button>
                      <button 
                        type="button"
                        onClick={() => setValue('idType', 'PAN')}
                        className={`flex-1 py-1.5 text-sm font-medium rounded transition-all ${selectedIdType === 'PAN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        PAN Card
                      </button>
                    </div>
                    <Input 
                      className="h-11 text-base font-mono uppercase bg-white border-slate-300 rounded-md shadow-sm placeholder:normal-case placeholder:font-sans" 
                      {...register('idNumber')} 
                      placeholder={selectedIdType === 'Aadhaar' ? 'Enter 12-digit Aadhaar Number' : 'Enter 10-character PAN Number'} 
                      maxLength={selectedIdType === 'Aadhaar' ? 12 : 10}
                    />
                    {errors.idNumber && <p className="text-xs text-red-500 mt-1">{errors.idNumber.message}</p>}
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="block text-sm font-medium text-slate-700">Specialization *</label>
                    <Input className="h-11 text-base bg-white border-slate-300 rounded-md shadow-sm" {...register('workSpecialization')} placeholder="e.g. Plumber, Electrician" />
                    {errors.workSpecialization && <p className="text-xs text-red-500 mt-1">{errors.workSpecialization.message}</p>}
                  </div>
                </div>
              </form>
            )}

            {onboardStep === 3 && (
              <div className="animate-slide-up space-y-6 text-center">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-slate-900">Take a Selfie</h2>
                  <p className="text-slate-500 mt-2">Required for security verification.</p>
                </div>

                <div className="relative w-48 h-48 mx-auto border-2 border-dashed border-slate-300 rounded-full overflow-hidden flex items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group">
                  
                  {selfieBase64 ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={selfieBase64} alt="Selfie" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                        <Camera size={32} className="mb-2" />
                        <span className="font-bold text-sm">Retake</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center text-slate-400 group-hover:text-brand-600 transition-colors relative z-10">
                      <Camera size={48} className="mx-auto mb-2 text-slate-300 group-hover:text-brand-400 group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-slate-700">Tap to Open Camera</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="user" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    onChange={handleSelfieUpload}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fixed Bottom Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 z-30 pb-safe">
          <div className="max-w-xl mx-auto flex gap-3">
            {onboardStep === 1 && (
              <Button type="button" variant="secondary" disabled className="w-full h-12 text-sm font-medium rounded-md cursor-not-allowed">
                Upload ID to Continue
              </Button>
            )}
            
            {onboardStep === 2 && (
              <Button 
                type="button" 
                className="w-full h-12 text-sm font-medium rounded-md bg-slate-900 hover:bg-slate-800 text-white cursor-pointer" 
                onClick={async () => {
                  const isValid = await trigger();
                  if (isValid) setOnboardStep(3);
                }}
              >
                Next Step
              </Button>
            )}

            {onboardStep === 3 && (
              <>
                <Button type="button" variant="outline" className="h-12 px-6 rounded-md bg-white font-medium text-slate-700" onClick={() => setOnboardStep(2)}>
                  Back
                </Button>
                <Button 
                  type="button" 
                  className="flex-1 h-12 text-sm font-medium rounded-md gap-2 bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50 cursor-pointer" 
                  disabled={isSubmitting || !selfieBase64} 
                  onClick={handleSubmit(onOnboardingSubmit)}
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : null}
                  Submit Profile
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Active Job Portal View
  const job = record.job;
  const isCompleted = job.state === 'Completed' || job.state === 'AwaitingRating';
  const isAwaitingConfirmation = job.state === 'AwaitingConfirmation';
  const stateConfig: Record<string, { label: string, color: string, icon: any }> = {
    Onboarded: { label: 'Assigned', color: 'bg-slate-100 text-slate-700', icon: Briefcase },
    OnSite: { label: 'On Site', color: 'bg-violet-100 text-violet-700', icon: MapPin },
    InProgress: { label: 'In Progress', color: 'bg-blue-100 text-blue-700', icon: Wrench },
    AwaitingConfirmation: { label: 'Awaiting Confirmation', color: 'bg-amber-100 text-amber-700', icon: Clock },
    Completed: { label: 'Completed', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
    AwaitingRating: { label: 'Completed', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 }
  };
  const config = stateConfig[job.state] || stateConfig.Onboarded;
  const StatusIcon = config.icon;

  const allSteps = ['Onboarded', 'InProgress', 'AwaitingConfirmation', 'Completed'];
  const currentStepIdx = allSteps.indexOf(job.state === 'AwaitingRating' ? 'Completed' : job.state === 'OnSite' ? 'Onboarded' : job.state);

  return (
    <div className="max-w-md mx-auto min-h-[100dvh] bg-slate-50 flex flex-col font-sans pb-24 selection:bg-brand-500/20 selection:text-brand-900 shadow-2xl border-x border-slate-200">
      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 transition-all duration-300 py-3 shadow-sm">
        <div className="flex items-center justify-between px-4 max-w-md mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-600 flex items-center justify-center shrink-0 shadow-sm border border-brand-700/50">
              <Briefcase className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">{t('servicePortal')}</h1>
              <p className="text-xs font-semibold text-slate-500">Job #{job.id.substring(0, 8)}</p>
            </div>
          </div>
          
          {/* Language Switcher */}
          <div className="relative group">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-full cursor-pointer transition-colors text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Languages size={14} className="text-slate-500" />
              {locale}
            </div>
            <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-xl shadow-lg border border-slate-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all origin-top-right transform scale-95 group-hover:scale-100 z-50 overflow-hidden">
              <button onClick={() => handleLanguageSwitch('en')} className={`w-full text-left px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors ${locale === 'en' ? 'text-brand-600 bg-brand-50/50' : 'text-slate-700'}`}>English</button>
              <button onClick={() => handleLanguageSwitch('hi')} className={`w-full text-left px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors border-t border-slate-100 ${locale === 'hi' ? 'text-brand-600 bg-brand-50/50' : 'text-slate-700'}`}>हिंदी (Hindi)</button>
              <button onClick={() => handleLanguageSwitch('ur')} className={`w-full text-left px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors border-t border-slate-100 ${locale === 'ur' ? 'text-brand-600 bg-brand-50/50' : 'text-slate-700'}`}>اردو (Urdu)</button>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-white px-5 pt-6 pb-8 border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            {t('jobOverview')} <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1"><Wrench size={10}/> {job.state}</span>
          </h3>
          {locale !== 'en' && Object.keys(translatedContent).length === 0 && (
            <button 
              onClick={() => handleAITranslate(false)}
              disabled={isTranslating}
              className="text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors uppercase tracking-wider"
            >
              {isTranslating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} {t('translate')}
            </button>
          )}
        </div>
        
        <div className="transition-all duration-300 overflow-hidden h-auto opacity-100">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">{translatedContent['job_title'] || job.jobType?.name}</h2>
            <button 
              onClick={() => handleSpeak('job-desc', (translatedContent['job_title'] || job.jobType?.name) + '. ' + (translatedContent['job_desc'] || job.description))}
              className="shrink-0 w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-100 transition-colors disabled:opacity-50"
              title="Listen to instructions"
              disabled={isGeneratingAudio === 'job-desc'}
            >
              {isGeneratingAudio === 'job-desc' ? <Loader2 size={14} className="animate-spin" /> : speakingId === 'job-desc' ? <Square size={14} className="fill-current" /> : <Volume2 size={16} />}
            </button>
          </div>
          <p className="text-[15px] text-slate-500 mt-3 whitespace-pre-wrap leading-relaxed">{translatedContent['job_desc'] || job.description}</p>
        </div>
        
        <div className="flex gap-2 mt-6">
          {allSteps.map((step, i) => (
            <div
              key={step}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i <= currentStepIdx ? 'bg-slate-800' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Location Card */}
        {!showBillingStep && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-50/80 border-b border-slate-100 px-5 py-4 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
                <MapPin size={15} className="text-slate-400" /> {t('serviceLocation')}
              </h3>
            </div>
            <div className="p-5">
              <p className="font-bold text-slate-900 text-[17px]">{translatedContent['outlet_name'] || job.outlet?.name}</p>
              <p className="text-slate-500 text-[15px] mt-1.5">{translatedContent['outlet_address'] || job.outlet?.address}</p>
            </div>
          </div>
        )}

        {/* Awaiting Confirmation State */}
        {isAwaitingConfirmation && (
          <div className="bg-amber-50 rounded-lg border border-amber-200 p-6 text-center shadow-sm mb-6">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <KeyRound size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t('workFinished')}</h3>
            <p className="text-slate-600 mt-2 text-sm">
              {t('askOtp')}
            </p>
          </div>
        )}

        {/* Task List */}
        {(job.state === 'InProgress' || job.state === 'AwaitingConfirmation') && job.tasks && job.tasks.length > 0 && (
          <div className="pt-2 mb-8">
            {job.tasks.filter((t: any) => t.status !== 'completed' && t.status !== 'skipped').length > 0 && (
              <>
                <h3 className="text-[12px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Wrench size={14} className="text-slate-400" /> {t('activeTasks')}
                </h3>
                <div className="space-y-4">
                  {job.tasks.filter((t: any) => t.status !== 'completed' && t.status !== 'skipped').map((task: any) => (
                    <div key={task.id} className="p-4 rounded-lg bg-white shadow-sm border border-slate-200 relative overflow-hidden">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 shrink-0 w-4 h-4 rounded-full border border-slate-300 bg-slate-50"></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 leading-tight">
                              {translatedContent[`task_${task.id}_title`] || task.title}
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleSpeak(`task-${task.id}`, (translatedContent[`task_${task.id}_title`] || task.title) + '. ' + (translatedContent[`task_${task.id}_desc`] || task.description || ''))}
                                className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition-colors disabled:opacity-50"
                                disabled={isGeneratingAudio === `task-${task.id}`}
                              >
                                {isGeneratingAudio === `task-${task.id}` ? <Loader2 size={10} className="animate-spin" /> : speakingId === `task-${task.id}` ? <Square size={10} className="fill-current" /> : <Volume2 size={12} />}
                              </button>
                              {task.isMandatory && (
                                <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-red-50 text-red-600 rounded border border-red-100">
                                  {t('mandatory')}
                                </span>
                              )}
                            </div>
                          </div>
                          {(translatedContent[`task_${task.id}_desc`] || task.description) && (
                            <p className="text-sm mt-1 text-slate-500 leading-relaxed">{translatedContent[`task_${task.id}_desc`] || task.description}</p>
                          )}
                          
                          {task.requiredMedia !== 'none' && (
                            <div className="mt-4 relative">
                              <input 
                                type="file" 
                                accept={task.requiredMedia === 'video' ? 'video/*' : task.requiredMedia === 'audio' ? 'audio/*' : 'image/*'} 
                                capture="environment" 
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) handlePhotoUpload(task.id, e.target.files[0]);
                                }}
                              />
                              <Button type="button" variant="outline" className="w-full h-10 bg-white text-slate-700 border-slate-200 hover:bg-slate-50 gap-2 font-medium rounded shadow-sm">
                                {uploadingItem === task.id ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} className="text-slate-400" />}
                                {t('uploadMedia')}
                              </Button>
                            </div>
                          )}
                          {(task.requiredMedia === 'none' || !task.requiredMedia) && (
                            <div className="mt-4">
                              <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => handleTaskComplete(task.id)}
                                className="w-full h-10 bg-white text-slate-700 border-slate-200 hover:bg-slate-50 gap-2 font-medium rounded shadow-sm"
                                disabled={uploadingItem === task.id}
                              >
                                {uploadingItem === task.id ? <Loader2 size={16} className="animate-spin text-slate-400" /> : <CheckCircle2 size={16} className="text-slate-400" />}
                                {t('markCompleted')}
                              </Button>
                            </div>
                          )}
                          <div className="mt-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSkipTaskId(task.id)}
                              className="text-xs font-semibold text-red-500 hover:text-red-700 underline underline-offset-2 transition-colors cursor-pointer"
                            >
                              {t('cannotComplete')}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            
            {/* Completed Tasks Accordion */}
            {job.tasks.filter((t: any) => t.status === 'completed' || t.status === 'skipped').length > 0 && (
              <div className="mt-6">
                <button 
                  onClick={() => setShowCompletedTasks(!showCompletedTasks)} 
                  className="flex items-center justify-between w-full text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 cursor-pointer"
                >
                  {t('completedTasks')} ({job.tasks.filter((t: any) => t.status === 'completed' || t.status === 'skipped').length})
                  <ArrowRight size={14} className={`transition-transform duration-300 ${showCompletedTasks ? '-rotate-90' : 'rotate-90'}`} />
                </button>
                
                {showCompletedTasks && (
                  <div className="space-y-2 animate-slide-up mt-3">
                    {job.tasks.filter((t: any) => t.status === 'completed' || t.status === 'skipped').map((task: any) => (
                      <div key={task.id} className="p-3 rounded-lg border bg-slate-50 border-slate-200 flex flex-col gap-1 opacity-80">
                         <div className="flex items-start gap-2">
                           {task.status === 'skipped' ? (
                             <AlertCircle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                           ) : (
                             <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                           )}
                           <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                             <span className={`text-sm font-medium ${task.status === 'skipped' ? 'text-slate-700' : 'text-slate-500 line-through decoration-slate-400'}`}>
                               {translatedContent[`task_${task.id}_title`] || task.title}
                             </span>
                             {task.status === 'skipped' && (
                               <span className="shrink-0 text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded border border-amber-200">
                                 {t('partiallyCompleted')}
                               </span>
                             )}
                           </div>
                         </div>
                         {task.status === 'skipped' && task.notes && (
                           <p className="text-[11px] text-slate-500 mt-1 pl-5">{t('reason')}: {task.notes}</p>
                         )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Empty placeholder since we moved AwaitingConfirmation above */}

        {isCompleted && !showBillingStep && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-emerald-50 rounded-md border border-emerald-100 p-6 text-center shadow-sm">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{t('jobComplete')}</h3>
              <p className="text-slate-600 mt-2 text-sm">{t('jobCompleteDesc')}</p>
              {record.job?.amcContractId && (
                <div className="mt-4 p-3 bg-brand-50 rounded-md border border-brand-100 text-brand-800 text-sm">
                  <ShieldCheck className="w-5 h-5 mx-auto mb-1 text-brand-600" />
                  <strong>{t('amcCoverageApplied')}</strong>
                  <p className="text-xs mt-1">{t('amcCoverageDesc')}</p>
                </div>
              )}
            </div>
            
            {!record.job?.amcContractId && (
              <Button onClick={() => setShowBillingStep(true)} className="w-full h-12 text-sm font-semibold rounded-md shadow-sm bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-2 cursor-pointer mt-4">
                {t('proceedToBilling')} <ArrowRight size={18} />
              </Button>
            )}
          </div>
        )}

        {isCompleted && showBillingStep && (
          <div className="space-y-4 animate-slide-up pb-10">
            <button 
              onClick={() => setShowBillingStep(false)} 
              className="text-sm font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-2 mb-4 transition-colors cursor-pointer"
            >
              <ArrowRight className="rotate-180" size={16} /> Back to Summary
            </button>
            
            {billingCurrentStep === 'invoice' && (
            <div className="bg-white rounded border border-slate-200 p-5 shadow-sm">
              <div className="mb-5">
                <h4 className="text-base font-semibold text-slate-800">Upload Billing & Invoices</h4>
                <p className="text-sm text-slate-500 mt-1">
                  Upload the final vendor invoice, extra material receipts, or work completion certificates.
                </p>
              </div>
              
              {record.job?.invoices?.length > 0 && (
                <div className="mb-6 space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Uploaded Documents</p>
                  {record.job.invoices.map((inv: any) => (
                    <div key={inv.id} className="flex justify-between items-center bg-slate-50/80 hover:bg-slate-50 p-3 rounded-lg border border-slate-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                          <Briefcase size={14} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{inv.type.replace(/([A-Z])/g, ' $1').trim()}</p>
                          {inv.amount > 0 && <p className="text-xs font-semibold text-slate-500">₹{inv.amount.toFixed(2)}</p>}
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none text-[10px] uppercase font-bold tracking-wider">Uploaded</Badge>
                    </div>
                  ))}
                </div>
              )}

              {!job.payment && (
                record.job?.invoices?.length > 0 && !showInvoiceForm ? (
                  <Button 
                    onClick={() => setShowInvoiceForm(true)} 
                    variant="outline" 
                    className="w-full h-10 text-sm font-medium rounded border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Plus size={16} className="me-2" /> Upload Another Document
                  </Button>
                ) : (
                  <form onSubmit={handleInvoiceUpload} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="invoiceType" className="text-xs font-medium text-slate-700">Document Type <span className="text-red-500">*</span></label>
                    <Select value={invoiceType} onValueChange={(val) => { if (val) setInvoiceType(val); }} required>
                      <SelectTrigger id="invoiceType" className="w-full h-10 bg-white border-slate-300 rounded text-slate-900 font-medium">
                        <SelectValue placeholder="Select document type...">
                          {invoiceType ? documentTypeLabels[invoiceType] : "Select document type..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="VendorInvoice">Vendor Invoice</SelectItem>
                        <SelectItem value="MaterialInvoice">Material Receipt</SelectItem>
                        <SelectItem value="WorkCompletionBill">Work Completion Bill</SelectItem>
                        <SelectItem value="ExpenseReceipt">Expense Receipt</SelectItem>
                        <SelectItem value="Other">Other Document</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-1">
                    <label htmlFor="invoiceAmount" className="text-xs font-medium text-slate-700">Amount (₹) <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500">₹</div>
                      <Input 
                        id="invoiceAmount"
                        type="number" 
                        step="0.01"
                        min="0.01"
                        required
                        placeholder="0.00" 
                        value={job.payment ? job.payment.amount : invoiceAmount}
                        onChange={(e) => setInvoiceAmount(e.target.value)}
                        disabled={!!job.payment}
                        className="w-full h-10 pl-7 pr-3 text-sm text-slate-900 bg-white border border-slate-300 rounded focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all outline-none disabled:opacity-70"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <label htmlFor="invoiceDescription" className="text-xs font-medium text-slate-700">Description</label>
                    <Input 
                      id="invoiceDescription"
                      type="text" 
                      placeholder="e.g. Extra wiring material" 
                      value={invoiceDescription}
                      onChange={(e) => setInvoiceDescription(e.target.value)}
                      className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">File Attachment <span className="text-red-500">*</span></label>
                    <div className="group relative border border-dashed border-slate-300 hover:border-slate-400 rounded bg-slate-50 p-1 text-center transition-colors cursor-pointer overflow-hidden">
                      <input 
                        type="file" 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setInvoiceFile(file);
                          if (file && file.type.startsWith('image/')) {
                            setInvoicePreviewUrl(URL.createObjectURL(file));
                          } else {
                            setInvoicePreviewUrl(null);
                          }
                        }}
                        accept="image/*,.pdf"
                      />
                      
                      {invoicePreviewUrl ? (
                        <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-slate-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={invoicePreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all">
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mb-2">
                              <Camera size={20} />
                            </div>
                            <span className="text-sm font-bold tracking-wide">Replace Image</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-6">
                          <div className="text-slate-400 mb-2">
                            <UploadCloud size={20} />
                          </div>
                          <span className="text-sm font-medium text-slate-700">
                            {invoiceFile ? invoiceFile.name : 'Click to select document'}
                          </span>
                          <span className="text-[11px] text-slate-500 mt-1">PDF, JPG, PNG</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="pt-3">
                    <Button 
                      type="submit" 
                      disabled={!invoiceFile || !invoiceAmount || parseFloat(invoiceAmount) <= 0 || isUploadingInvoice} 
                      className="w-full h-10 text-sm font-medium rounded bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isUploadingInvoice ? (
                        <><Loader2 className="animate-spin me-2" size={18} /> Uploading...</>
                      ) : (
                        <><UploadCloud size={18} className="me-2" /> Submit Invoice</>
                      )}
                    </Button>
                    
                    {record.job?.invoices?.length > 0 && (
                      <Button 
                        type="button"
                        variant="ghost"
                        onClick={() => setShowInvoiceForm(false)}
                        className="w-full h-10 mt-2 text-sm font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
                )
              )}
              
              {!job.payment && (!job.amcContractId || job.isAmcOptOut) && (
                <Button 
                  onClick={() => setBillingCurrentStep('payment')}
                  variant="outline"
                  className="w-full h-10 mt-4 text-sm font-medium rounded border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Proceed to Payment <ArrowRight size={16} className="ml-2" />
                </Button>
              )}
            </div>
            )}

            {/* Direct Payment Section */}
            {billingCurrentStep === 'payment' && !job.payment && (!job.amcContractId || job.isAmcOptOut) && (
              <div className="bg-white rounded border border-slate-200 p-5 shadow-sm mt-0">
                <button 
                  onClick={() => setBillingCurrentStep('invoice')} 
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 mb-4 transition-colors cursor-pointer"
                >
                  <ArrowRight className="rotate-180" size={12} /> Back to Invoices
                </button>
                <div className="mb-4 text-left">
                  <h4 className="text-base font-semibold text-slate-800">Record Payment Collected</h4>
                  <p className="text-sm text-slate-500 mt-1">
                    If you collected cash or direct payment from the outlet on behalf of the vendor, record it here.
                  </p>
                </div>
                
                {!showPaymentForm ? (
                  <Button 
                    variant="outline" 
                    className="w-full h-10 text-sm font-medium rounded border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer" 
                    onClick={() => setShowPaymentForm(true)}
                  >
                    Record Payment
                  </Button>
                ) : (
                  <form onSubmit={handlePaymentRecord} className="space-y-4 text-left">
                    <div className="space-y-1">
                      <label htmlFor="amount" className="text-xs font-medium text-slate-700">Amount Collected <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500">₹</div>
                        <Input 
                          id="amount" 
                          type="number" 
                          name="amount" 
                          step="0.01" 
                          min="0.01" 
                          required 
                          placeholder="0.00" 
                          className="w-full h-10 pl-7 pr-3 text-sm text-slate-900 bg-white border border-slate-300 rounded focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all outline-none" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <label htmlFor="paymentMethod" className="text-xs font-medium text-slate-700">Payment Method <span className="text-red-500">*</span></label>
                      <Select name="paymentMethod" value={paymentMethod} onValueChange={(val) => { if (val) setPaymentMethod(val); }} required>
                        <SelectTrigger id="paymentMethod" className="w-full h-10 bg-white border-slate-300 rounded text-slate-900 font-medium">
                          <SelectValue placeholder="Select method...">
                            {paymentMethod ? paymentMethodLabels[paymentMethod] : "Select method..."}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="UPI">UPI</SelectItem>
                          <SelectItem value="Card">Card</SelectItem>
                          <SelectItem value="BankTransfer">Bank Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-1">
                      <label htmlFor="paidBy" className="text-xs font-medium text-slate-700">Paid By</label>
                      <Input 
                        id="paidBy" 
                        type="text" 
                        name="paidBy" 
                        placeholder="Person's name" 
                        className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all outline-none" 
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label htmlFor="referenceNumber" className="text-xs font-medium text-slate-700">Reference (Optional)</label>
                      <Input 
                        id="referenceNumber" 
                        type="text" 
                        name="referenceNumber" 
                        placeholder="Transaction ID" 
                        className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all outline-none" 
                      />
                    </div>
                    
                    <div className="flex gap-3 pt-3">
                      <Button 
                        type="button" 
                        variant="outline" 
                        className="flex-1 h-10 text-sm font-medium rounded border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer" 
                        onClick={() => setShowPaymentForm(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={isRecordingPayment} 
                        className="flex-1 h-10 text-sm font-medium rounded bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors cursor-pointer"
                      >
                        {isRecordingPayment ? <Loader2 className="animate-spin me-2" size={16} /> : null}
                        Save Payment
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
            
            {job.payment && (
              <div className="bg-emerald-50/50 rounded-xl border border-emerald-100 p-5 text-left shadow-sm">
                <div className="flex items-center gap-2 mb-3 border-b border-emerald-100/50 pb-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 size={14} />
                  </div>
                  <h4 className="text-sm font-bold text-emerald-800">Payment Recorded</h4>
                </div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-slate-500">Amount</span>
                  <span className="text-sm font-bold text-slate-900">₹{job.payment.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Method</span>
                  <span className="text-sm font-semibold text-slate-700">{job.payment.paymentMethod}</span>
                </div>
              </div>
            )}

            {record.job?.invoices?.length > 0 && job.payment && (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 text-left shadow-sm">
                <h4 className="text-base font-bold text-slate-900 mb-2">Ready to Close</h4>
                <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                  All bills and payments are recorded. To receive future jobs directly on your phone, download the internal app and log in using the credentials provided during onboarding.
                </p>
                <Button 
                  variant="default" 
                  className="w-full h-11 text-sm font-bold tracking-wide rounded-lg bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition-colors cursor-pointer" 
                  onClick={() => { window.close(); toast.success('You may close this tab'); }}
                >
                  Close Window
                </Button>
              </div>
            )}
          </div>
        )}
      </div>


      {/* OTP Completion Dialog */}
      {showOtpDialog && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-lg w-full max-w-sm shadow-xl animate-slide-up overflow-hidden border border-slate-200">
            <div className="bg-slate-50 border-b border-slate-200 p-5 text-center">
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-900">{t('enterCompletionOtp', { fallback: 'Enter Completion OTP' })}</h3>
              <p className="text-xs text-slate-500 mt-1">{t('askManagerCompletionCode', { fallback: 'Ask the outlet manager for the satisfaction or rejection code.' })}</p>
            </div>
            <div className="p-5 space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                className="h-14 text-2xl text-center font-mono font-bold tracking-[0.5em] bg-white border-slate-300 rounded-md shadow-sm placeholder:tracking-normal placeholder:font-sans placeholder:text-base placeholder:text-slate-400"
                value={otpInput}
                onChange={(e) => { setOtpInput(e.target.value.replace(/\D/g, '')); setOtpError(''); }}
                autoFocus
              />
              {otpError && (
                <p className="text-sm font-medium text-red-600 text-center">{otpError}</p>
              )}
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-11 rounded-md font-semibold cursor-pointer shadow-sm border-slate-300"
                  onClick={() => { setShowOtpDialog(false); setOtpInput(''); setOtpError(''); }}
                  disabled={isUpdating}
                >
                  {t('cancel', { fallback: 'Cancel' })}
                </Button>
                <Button
                  type="button"
                  className="flex-1 h-11 rounded-md font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                  onClick={handleCompletionOtpSubmit}
                  disabled={isUpdating || otpInput.length < 4}
                >
                  {isUpdating ? <Loader2 className="animate-spin me-2" size={16} /> : null}
                  {t('confirm', { fallback: 'Confirm' })}
                </Button>
              </div>
              <div className="text-center pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50"
                  onClick={handleResendOtp}
                  disabled={isResendingOtp || resendCooldown > 0}
                >
                  {isResendingOtp ? (
                    <><Loader2 className="animate-spin me-2" size={14} /> {t('requesting', { fallback: 'Requesting...' })}</>
                  ) : resendCooldown > 0 ? (
                    `${t('requestOtpAgain', { fallback: 'Request OTP Again' })} (${resendCooldown}s)`
                  ) : (
                    t('requestOtpAgain', { fallback: 'Request OTP Again' })
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Start OTP Dialog */}
      {showStartOtpDialog && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-lg w-full max-w-sm shadow-xl animate-slide-up overflow-hidden border border-slate-200">
            <div className="bg-slate-50 border-b border-slate-200 p-5 text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-900">{t('enterStartOtp', { fallback: 'Enter Start OTP' })}</h3>
              <p className="text-xs text-slate-500 mt-1">{t('askManagerStartCode', { fallback: 'Ask the outlet manager for the start verification code.' })}</p>
            </div>
            <div className="p-5 space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                className="h-14 text-2xl text-center font-mono font-bold tracking-[0.5em] bg-white border-slate-300 rounded-md shadow-sm placeholder:tracking-normal placeholder:font-sans placeholder:text-base placeholder:text-slate-400"
                value={startOtpInput}
                onChange={(e) => { setStartOtpInput(e.target.value.replace(/\D/g, '')); setStartOtpError(''); }}
                autoFocus
              />
              {startOtpError && (
                <p className="text-sm font-medium text-red-600 text-center">{startOtpError}</p>
              )}
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-11 rounded-md font-semibold cursor-pointer shadow-sm border-slate-300"
                  onClick={() => { setShowStartOtpDialog(false); setStartOtpInput(''); setStartOtpError(''); }}
                  disabled={isUpdating}
                >
                  {t('cancel', { fallback: 'Cancel' })}
                </Button>
                <Button
                  type="button"
                  className="flex-1 h-11 rounded-md font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
                  onClick={handleStartJobSubmit}
                  disabled={isUpdating || startOtpInput.length < 4}
                >
                  {isUpdating ? <Loader2 className="animate-spin me-2" size={16} /> : null}
                  {t('startWork', { fallback: 'Start Work' })}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Bar (Not Fixed) */}
      {!isCompleted && (
        <div className="mt-2 mb-6 mx-4 p-4 bg-white rounded-xl shadow-sm border border-slate-200">
            {job.state === 'Onboarded' && (
               <Button onClick={() => { setShowStartOtpDialog(true); setStartOtpInput(''); setStartOtpError(''); }} disabled={isUpdating} className="w-full h-12 text-base font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors">
                 {isUpdating ? <Loader2 className="animate-spin me-2" size={18} /> : <Wrench className="me-2" size={18} />} {t('startWork')}
               </Button>
            )}
            {job.state === 'OnSite' && (
               <Button onClick={() => { setShowStartOtpDialog(true); setStartOtpInput(''); setStartOtpError(''); }} disabled={isUpdating} className="w-full h-12 text-base font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors">
                 {isUpdating ? <Loader2 className="animate-spin me-2" size={18} /> : <Wrench className="me-2" size={18} />} {t('startWork')}
               </Button>
            )}
            {job.state === 'InProgress' && (
              <>
                {job.tasks.filter((t: any) => t.isMandatory && t.status !== 'completed' && t.status !== 'skipped').length === 0 ? (
                  <Button
                    type="button"
                    className="w-full h-12 text-sm font-bold rounded-lg gap-2 shadow-sm bg-brand-600 hover:bg-brand-700 text-white cursor-pointer"
                    disabled={isUpdating}
                    onClick={() => handleStateAdvance('AwaitingConfirmation')}
                  >
                    {isUpdating ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                    {job.tasks.some((t: any) => t.status === 'skipped') ? t('partiallyCompleteJob', { fallback: 'Partially Complete Job' }) : t('markWorkFinished')}
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full h-12 text-sm font-bold rounded-lg gap-2 text-slate-500 cursor-not-allowed disabled:opacity-100"
                      disabled
                    >
                      <CheckCircle2 size={18} />
                      {t('markWorkFinished')}
                    </Button>
                    <p className="text-xs text-center font-medium text-slate-500">{t('completeMandatoryFirst')}</p>
                  </div>
                )}
              </>
            )}
            {job.state === 'AwaitingConfirmation' && (
               <Button 
                 onClick={() => { setShowOtpDialog(true); setOtpInput(''); setOtpError(''); }}
                 disabled={isUpdating} 
                 className="w-full h-12 text-base font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
               >
                 <KeyRound className="me-2" size={18} /> {t('enterOtp')}
               </Button>
            )}
        </div>
      )}
      {/* Skip Task Dialog */}
      {skipTaskId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center transition-all">
          <div className="bg-white w-full max-w-md sm:rounded-xl rounded-t-xl shadow-2xl animate-slide-up overflow-hidden border border-slate-200/50">
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <AlertCircle size={20} strokeWidth={2.5} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">{t('cannotComplete')}</h3>
              </div>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                {t('provideDetailedReason', { fallback: 'Please provide a detailed reason and photographic proof explaining why this task cannot be completed.' })}
              </p>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">{t('reason')} <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <textarea 
                      value={skipReason}
                      onChange={(e) => {
                        setSkipReason(e.target.value);
                        setSkipReasonEnglish(null); // invalidate english summary if manually edited
                      }}
                      className="w-full h-28 p-3.5 pr-12 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 resize-none focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all outline-none"
                      placeholder={t('reasonExample', { fallback: 'e.g. Required parts are unavailable, or the customer refused this specific service...' })}
                      disabled={isSummarizing || isSkippingTask}
                    />
                    <button
                      type="button"
                      onClick={toggleListening}
                      disabled={isSummarizing || isSkippingTask}
                      className={`absolute bottom-3 right-3 p-2 rounded-full transition-colors ${
                        isListening 
                          ? 'bg-red-100 text-red-600 animate-pulse' 
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      }`}
                      title="Speak reason"
                    >
                      {isSummarizing ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Mic size={16} />
                      )}
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">{t('photoProof')} <span className="text-red-500">*</span></label>
                  {skipProofBase64 ? (
                    <div className="relative border border-slate-200 rounded-lg overflow-hidden h-40 group bg-slate-900 shadow-sm">
                      <img src={skipProofBase64} alt="Proof" className="w-full h-full object-contain opacity-90 group-hover:opacity-70 transition-opacity" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="secondary" size="sm" onClick={() => setSkipProofBase64(null)} className="h-9 px-4 text-xs font-semibold bg-white/90 hover:bg-white text-slate-900 shadow-sm">
                          <Camera size={14} className="mr-2" /> {t('retakePhoto')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative border-2 border-dashed border-slate-200 rounded-lg h-40 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100/50 hover:border-slate-300 transition-colors cursor-pointer text-slate-400 hover:text-slate-600">
                      <div className="w-12 h-12 bg-white rounded-full shadow-sm border border-slate-100 flex items-center justify-center mb-3">
                        <Camera size={20} className="text-slate-400" />
                      </div>
                      <span className="text-sm font-semibold text-slate-600">{t('tapToUpload')}</span>
                      <span className="text-[11px] font-medium text-slate-400 mt-1">{t('clearPhoto')}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        capture="environment"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            try {
                              const base64 = await fileToBase64(file);
                              setSkipProofBase64(base64);
                            } catch (err) {
                              toast.error('Failed to process image');
                            }
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
              <Button type="button" variant="ghost" className="flex-1 h-11 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/50" onClick={() => { setSkipTaskId(null); setSkipProofBase64(null); setSkipReason(''); setSkipReasonEnglish(null); setIsListening(false); }}>
                {t('cancel')}
              </Button>
              <Button type="button" className="flex-1 h-11 text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none transition-all" disabled={isSkippingTask || isSummarizing || isListening || !skipReason.trim() || !skipProofBase64} onClick={handleSkipTaskSubmit}>
                {isSkippingTask ? <><Loader2 className="animate-spin mr-2" size={16} /> {t('submitting')}</> : t('confirmSkip')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
