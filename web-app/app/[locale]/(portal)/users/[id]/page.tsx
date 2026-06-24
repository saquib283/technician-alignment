'use client';
import { use } from 'react';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserSchema } from '@/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Save, ArrowLeft, UploadCloud, Loader2, ShieldCheck, Shield, Activity, Store, Wrench, CheckCircle2, Check, User, Mail, Phone, Calendar, Hash, Image as ImageIcon, MapPin, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { createUserAction, updateUserAction, resetUserPasswordAction } from '@/actions/users';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useTranslations } from 'next-intl';

type UserForm = z.infer<typeof UserSchema>;

const ROLE_LABELS: Record<string, string> = {
  admin: 'System Admin',
  sub_admin: 'Sub Administrator', 
  operations: 'Operations Manager',
  outlet: 'Outlet User',
  internal_technician: 'Internal Technician'
};

const ROLE_ICONS: Record<string, any> = {
  admin: <ShieldCheck className="w-4 h-4 text-purple-500" />,
  sub_admin: <Shield className="w-4 h-4 text-blue-500" />,
  operations: <Activity className="w-4 h-4 text-emerald-500" />,
  outlet: <Store className="w-4 h-4 text-orange-500" />,
  internal_technician: <Wrench className="w-4 h-4 text-slate-500" />
};

export default function UserFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === 'new';
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const profilePhotoRef = useRef<HTMLInputElement>(null);
  const idProofRef = useRef<HTMLInputElement>(null);
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const tToast = useTranslations('Toasts');

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const { data: user, isLoading: isLoadingUser } = useQuery<any>({
    queryKey: ['users', id],
    queryFn: () => api.get(`/users/${id}`),
    enabled: !isNew,
  });

  const { data: outlets = [], isLoading: isLoadingOutlets } = useQuery<any[]>({
    queryKey: ['outlets'],
    queryFn: () => api.get('/outlets'),
  });

  const { data: jobTypes = [], isLoading: isLoadingJobTypes } = useQuery<any[]>({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types'),
  });

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<UserForm>({
    // @ts-expect-error ZodResolver
    resolver: zodResolver(UserSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'operations',
      active: true,
      scopedOutletIds: [],
      skills: [],
    }
  });

  const isInitialized = useRef(false);

  useEffect(() => {
    if (user && !isInitialized.current) {
      reset({
        ...user,
        outletId: user.outletId || undefined,
        employeeId: user.employeeId || undefined,
        homeBaseLat: user.homeBaseLat || undefined,
        homeBaseLong: user.homeBaseLong || undefined,
        joiningDate: user.joiningDate ? new Date(user.joiningDate).toISOString().split('T')[0] : undefined,
      });
      isInitialized.current = true;
    }
  }, [user, reset]);

  const role = watch('role');
  const active = watch('active');
  const skills = watch('skills') || [];
  const scopedOutletIds = watch('scopedOutletIds') || [];

  const toggleSkill = (jobTypeId: string) => {
    const newSkills = skills.includes(jobTypeId) 
      ? skills.filter(id => id !== jobTypeId)
      : [...skills, jobTypeId];
    setValue('skills', newSkills, { shouldDirty: true });
  };

  const toggleOutlet = (outletId: string) => {
    const newOutlets = scopedOutletIds.includes(outletId)
      ? scopedOutletIds.filter(id => id !== outletId)
      : [...scopedOutletIds, outletId];
    setValue('scopedOutletIds', newOutlets, { shouldDirty: true });
  };

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'skills' && Array.isArray(value)) {
          value.forEach(v => formData.append('skills', v));
        } else if (key === 'scopedOutletIds' && Array.isArray(value)) {
          value.forEach(v => formData.append('scopedOutletIds', v));
        } else if (value !== undefined && value !== null) {
          formData.append(key, value.toString());
        }
      });

      if (profilePhotoFile) formData.append('profilePhoto', profilePhotoFile);
      if (idProofFile) formData.append('idProof', idProofFile);

      let res;
      if (isNew) {
        res = await createUserAction(formData);
      } else {
        res = await updateUserAction(id, formData);
      }
      
      if (res.success) {
        toast.success(tToast('userSaved'));
        router.push('/users');
      } else {
        toast.error(tToast('userSaveFailed'));
      }
    } catch (err) {
      console.error(err);
      toast.error(tToast('errorSaving'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast.error(tToast('passwordLength'));
      return;
    }
    setIsResetting(true);
    try {
      const res = await resetUserPasswordAction(id, newPassword);
      if (res.success) {
        toast.success(tToast('passwordReset'));
        setResetModalOpen(false);
        setNewPassword('');
      } else {
        toast.error(tToast('passwordResetFailed'));
      }
    } catch {
      toast.error(tToast('errorOccurred'));
    } finally {
      setIsResetting(false);
    }
  };

  if ((!isNew && isLoadingUser) || isLoadingOutlets || isLoadingJobTypes) {
    return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-brand-500" /></div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 animate-fade-in max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 sticky top-4 z-10">
        <div className="flex items-center gap-5">
          <Button variant="outline" size="icon" asChild className="rounded-full h-12 w-12 border-slate-200 hover:bg-slate-50 transition-colors shadow-sm">
            <Link href="/users"><ArrowLeft size={20} className="rtl:rotate-180 text-slate-600" /></Link>
          </Button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{isNew ? 'Register User' : 'Edit Profile'}</h1>
              <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase ring-1 ring-inset ${active ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-slate-100 text-slate-500 ring-slate-400/20'}`}>
                {active ? 'Active' : 'Suspended'}
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">Manage user credentials, roles, and access scopes.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-3 cursor-pointer group/toggle">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider group-hover/toggle:text-slate-700 transition-colors">Account Access</span>
            <div className="relative flex items-center justify-center">
              <input 
                type="checkbox" 
                {...register('active')}
                className="peer appearance-none w-12 h-6 bg-slate-200 rounded-full checked:bg-emerald-500 transition-colors cursor-pointer"
              />
              <div className="absolute start-1 top-1 w-4 h-4 bg-white rounded-full peer-checked:translate-x-6 transition-transform shadow-sm pointer-events-none"></div>
            </div>
          </label>

          {!isNew && (
            <Button type="button" variant="outline" className="h-11 font-bold text-slate-700 bg-white" onClick={() => setResetModalOpen(true)}>
              Reset Password
            </Button>
          )}

          <Button type="submit" disabled={isSubmitting} className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-md transition-all h-12 px-6 rounded-xl font-bold">
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save size={18} />} 
            {isSubmitting ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 rounded-t-2xl">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <User size={20} className="text-brand-500" />
                Personal Information
              </h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 flex flex-col gap-4 pb-4 border-b border-slate-100">
                <input 
                  type="file" 
                  ref={profilePhotoRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={(e) => setProfilePhotoFile(e.target.files?.[0] || null)}
                />
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Profile Photo</label>
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                      {profilePhotoFile || user?.profilePhotoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={profilePhotoFile ? URL.createObjectURL(profilePhotoFile) : user?.profilePhotoUrl} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User className="text-slate-300 w-10 h-10" />
                      )}
                    </div>
                    <div className="flex flex-col items-center sm:items-start gap-1 w-full sm:w-auto mt-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        className="w-full sm:w-auto gap-2 bg-white"
                        onClick={() => profilePhotoRef.current?.click()}
                      >
                        <UploadCloud size={16} /> {profilePhotoFile || user?.profilePhotoUrl ? 'Change Photo' : 'Upload Photo'}
                      </Button>
                      {profilePhotoFile && <span className="text-xs text-slate-500 truncate max-w-[200px] mt-1">{profilePhotoFile.name}</span>}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <User className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                  <Input {...register('name')} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="Jane Doe" />
                </div>
                {errors.name && <p className="text-xs text-red-500 font-medium">{errors.name.message}</p>}
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                  <Input type="email" {...register('email')} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="jane@example.com" />
                </div>
                {errors.email && <p className="text-xs text-red-500 font-medium">{errors.email.message}</p>}
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                  <Input {...register('phone')} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="9876543210" />
                </div>
                {errors.phone && <p className="text-xs text-red-500 font-medium">{errors.phone.message}</p>}
              </div>

              {isNew && (
                <div className="space-y-2 md:col-span-2 pt-4 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Initial Password</label>
                  <Input type="password" {...register('password' as any)} className="h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="Must be at least 6 characters" />
                  {(errors as any).password && <p className="text-xs text-red-500 font-medium">{(errors as any).password.message}</p>}
                </div>
              )}
            </div>
          </div>

          {role === 'outlet' && (
            <div className="bg-white rounded-2xl shadow-sm border border-orange-200 relative">
              <div className="absolute top-0 start-0 w-1 h-full bg-orange-400 rounded-s-2xl"></div>
              <div className="p-6 border-b border-orange-50 bg-orange-50/30 rounded-t-2xl">
                <h2 className="text-lg font-bold text-orange-900 flex items-center gap-2">
                  <Store size={20} className="text-orange-500" />
                  Outlet Assignment
                </h2>
                <p className="text-sm text-orange-700/70 mt-1">This user will only have access to data for the selected outlet.</p>
              </div>
              <div className="p-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Primary Outlet</label>
                  {outlets.length === 0 ? (
                    <div className="p-3 border rounded-xl bg-slate-50 text-sm text-slate-500 flex items-center gap-2">
                      <Store className="w-4 h-4 text-slate-400" />
                      No outlets available. Create an outlet first.
                    </div>
                  ) : (
                    <Select value={watch('outletId') || null} onValueChange={(val) => setValue('outletId', val || undefined)}>
                      <SelectTrigger className="h-11 bg-slate-50/50 border-slate-200">
                        <SelectValue placeholder="Select an outlet...">
                          { }
                          {watch('outletId') ? outlets.find((o: any) => o.id === watch('outletId'))?.name : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {outlets.map((o: any) => (
                          <SelectItem key={o.id} value={o.id} label={o.name}>{o.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>
          )}

          {role === 'sub_admin' && (
            <div className="bg-white rounded-2xl shadow-sm border border-blue-200 relative">
              <div className="absolute top-0 start-0 w-1 h-full bg-blue-400 rounded-s-2xl"></div>
              <div className="p-6 border-b border-blue-50 bg-blue-50/30 rounded-t-2xl">
                <h2 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                  <Shield size={20} className="text-blue-500" />
                  Sub-Admin Scope
                </h2>
                <p className="text-sm text-blue-700/70 mt-1">Select the outlets this administrator is allowed to manage.</p>
              </div>
              <div className="p-6">
                {outlets.length === 0 ? (
                  <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                    <Store className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-600">No Outlets Found</p>
                    <p className="text-xs text-slate-500 mt-1">Please create outlets in the system before assigning scopes.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {outlets.map((o: any) => (
                      <label 
                        key={o.id} 
                        className={`flex items-start gap-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                          scopedOutletIds.includes(o.id) 
                          ? 'border-blue-500 bg-blue-50/50 shadow-sm' 
                          : 'border-slate-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        <div className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                          scopedOutletIds.includes(o.id) ? 'bg-blue-500 border-blue-500' : 'border-slate-300'
                        }`}>
                          {scopedOutletIds.includes(o.id) && <Check size={14} strokeWidth={3} className="text-white" />}
                        </div>
                        <input 
                          type="checkbox" 
                          className="hidden" 
                          checked={scopedOutletIds.includes(o.id)}
                          onChange={() => toggleOutlet(o.id)} 
                        />
                        <div>
                          <span className="font-bold text-slate-800 block text-sm">{o.name}</span>
                          <span className="text-xs text-slate-500 mt-0.5 block">{o.code}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {role === 'internal_technician' && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50 rounded-t-2xl">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Wrench size={20} className="text-slate-500" />
                  Technician Profile
                </h2>
              </div>
              <div className="p-6 space-y-8">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Employee ID</label>
                    <div className="relative">
                      <Hash className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                      <Input {...register('employeeId')} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base font-mono uppercase" placeholder="EMP-001" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Joining Date</label>
                    <div className="relative">
                      <Calendar className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                      <Input type="date" {...register('joiningDate')} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Home Base Latitude</label>
                    <div className="relative">
                      <MapPin className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                      <Input type="number" step="any" {...register('homeBaseLat', { setValueAs: v => v === '' || Number.isNaN(Number(v)) ? undefined : Number(v) })} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="28.6139" />
                    </div>
                    {errors.homeBaseLat && <p className="text-xs text-red-500 font-medium">{errors.homeBaseLat.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Home Base Longitude</label>
                    <div className="relative">
                      <MapPin className="absolute start-4 top-3.5 text-slate-400 w-4 h-4" />
                      <Input type="number" step="any" {...register('homeBaseLong', { setValueAs: v => v === '' || Number.isNaN(Number(v)) ? undefined : Number(v) })} className="ps-11 h-11 bg-slate-50/50 border-slate-200 focus:bg-white text-base" placeholder="77.2090" />
                    </div>
                    {errors.homeBaseLong && <p className="text-xs text-red-500 font-medium">{errors.homeBaseLong.message}</p>}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Verified Skills (Job Types)</label>
                  <p className="text-sm text-slate-500 mb-3">Jobs will only be dispatched to technicians with the matching skill tags.</p>
                  <div className="flex flex-wrap gap-2">
                    {jobTypes.map((jt: any) => {
                      const isSelected = skills.includes(jt.id);
                      return (
                        <button
                          key={jt.id}
                          type="button"
                          onClick={() => toggleSkill(jt.id)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all shadow-sm ${
                            isSelected 
                            ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-300 border-transparent' 
                            : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isSelected && <CheckCircle2 size={16} className="text-brand-400" />}
                          {jt.name}
                        </button>
                      );
                    })}
                  </div>
                  {errors.skills && <p className="text-xs text-red-500 font-medium">{errors.skills.message}</p>}
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <input 
                    type="file" 
                    ref={idProofRef} 
                    className="hidden" 
                    accept="image/*,.pdf"
                    onChange={(e) => setIdProofFile(e.target.files?.[0] || null)}
                  />

                  <div className="space-y-3 max-w-sm">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">ID Proof Document</label>
                    <div 
                      className={`h-20 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-colors cursor-pointer group ${
                        idProofFile ? 'bg-brand-50 border-brand-300 hover:bg-brand-100' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                      onClick={() => idProofRef.current?.click()}
                    >
                      {idProofFile ? (
                        <>
                          <CheckCircle2 className="text-brand-500 mb-1" size={24} />
                          <span className="text-xs font-bold text-brand-700 truncate px-4 max-w-full">{idProofFile.name}</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="text-slate-400 group-hover:text-brand-500 mb-1" size={24} />
                          <span className="text-xs font-bold text-slate-500 group-hover:text-brand-600">Upload Aadhaar/PAN</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-brand-200 overflow-hidden relative">
            <div className="absolute top-0 start-0 w-1 h-full bg-brand-400"></div>
            <div className="p-6 border-b border-brand-50 bg-brand-50/30">
              <h2 className="text-lg font-bold text-brand-900 flex items-center gap-2">
                <ShieldCheck size={20} className="text-brand-500" />
                Access Privileges
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">System Role</label>
                <Select value={role || null} onValueChange={(val) => setValue('role', val as any)}>
                  <SelectTrigger className="h-12 bg-slate-50/50 border-slate-200 text-slate-800 font-medium hover:bg-white focus:ring-brand-500 focus:border-brand-500">
                    <SelectValue placeholder="Select role">
                      <div className="flex items-center gap-2">
                        {ROLE_ICONS[role]}
                        {ROLE_LABELS[role]}
                      </div>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-white border-slate-200 text-slate-800 shadow-lg">
                    {Object.entries(ROLE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key} label={label} className="focus:bg-brand-50 focus:text-brand-900 cursor-pointer">
                        <div className="flex items-center gap-2">
                          {ROLE_ICONS[key]}
                          {label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Role Capabilities</h3>
                <ul className="space-y-2.5">
                  {role === 'admin' && (
                    <>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Full system access</li>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> View all analytics</li>
                    </>
                  )}
                  {role === 'sub_admin' && (
                    <>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Manage assigned outlets</li>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Review service requests</li>
                    </>
                  )}
                  {role === 'operations' && (
                    <>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Dispatch jobs</li>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Review completed work</li>
                    </>
                  )}
                  {role === 'outlet' && (
                    <>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Raise service requests</li>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Verify technician OTPs</li>
                    </>
                  )}
                  {role === 'internal_technician' && (
                    <>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Receive job dispatches</li>
                      <li className="flex gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-brand-500 shrink-0 mt-0.5" /> Perform field workflows</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 shadow-2xl rounded-2xl">
          <div className="bg-gradient-to-b from-slate-50 to-white px-6 pt-6 pb-4 border-b border-slate-100">
            <DialogHeader>
              <div className="mx-auto bg-brand-100 w-14 h-14 rounded-full flex items-center justify-center mb-4">
                <ShieldCheck className="w-7 h-7 text-brand-600" />
              </div>
              <DialogTitle className="text-center text-xl font-bold text-slate-800">Reset User Password</DialogTitle>
              <DialogDescription className="text-center text-slate-500 font-medium mt-1.5">
                Set a secure new password for this user. They can log in immediately.
              </DialogDescription>
            </DialogHeader>
          </div>
          
          <div className="px-6 py-5">
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">New Password</label>
              <div className="relative">
                <Lock className="absolute start-4 top-3.5 text-slate-400 w-5 h-5" />
                <Input 
                  type="text" 
                  value={newPassword} 
                  onChange={e => setNewPassword(e.target.value)} 
                  placeholder="Enter a strong password"
                  className="ps-12 h-12 bg-slate-50/50 border-slate-200 focus:bg-white text-base rounded-xl transition-all"
                />
              </div>
              {newPassword.length > 0 && newPassword.length < 6 && (
                <p className="text-xs font-medium text-red-500 ms-1 mt-2">Password must be at least 6 characters</p>
              )}
            </div>
          </div>
          
          <div className="bg-slate-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setResetModalOpen(false)} className="rounded-xl font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 h-11 px-5">
              Cancel
            </Button>
            <Button onClick={handleResetPassword} disabled={isResetting || newPassword.length < 6} className="rounded-xl font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-sm px-6 h-11 transition-all">
              {isResetting ? <Loader2 className="w-5 h-5 animate-spin me-2" /> : null}
              {isResetting ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Debug view for unhandled validation errors */}
      {Object.keys(errors).length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg mt-6">
          <h4 className="text-sm font-bold text-red-800 mb-2">Form Validation Errors (Please fix these before saving):</h4>
          <ul className="list-disc ps-5 text-sm text-red-700">
            {Object.entries(errors).map(([key, err]) => (
              <li key={key}><span className="font-semibold">{key}</span>: {err?.message as string}</li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
