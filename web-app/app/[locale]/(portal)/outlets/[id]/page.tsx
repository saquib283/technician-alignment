'use client';
import { use } from 'react';

import { useState, useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OutletSchema } from '@/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, ArrowLeft, MapPin, Loader2, Info, Phone, Clock, Store, CheckCircle, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { TimePicker } from '@/components/ui/time-picker';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { updateOutletAction, createOutletAction } from '@/actions/outlets';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

const MapPicker = dynamic(() => import('@/components/outlets/map-picker'), { 
  ssr: false,
  loading: () => <div className="h-[340px] w-full bg-slate-50 flex items-center justify-center animate-pulse text-slate-400 font-medium tracking-wide">Initializing Map...</div>
});

type OutletForm = z.infer<typeof OutletSchema>;

const DEFAULT_HOURS = { start: '09:00', end: '18:00', closed: false };

export default function OutletFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === 'new';
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const tToast = useTranslations('Toasts');

  const { data: outlet, isLoading } = useQuery<any>({
    queryKey: ['outlets', id],
    queryFn: () => api.get(`/outlets/${id}`),
    enabled: !isNew,
  });

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<OutletForm>({
    // @ts-expect-error ZodResolver
    resolver: zodResolver(OutletSchema),
    defaultValues: {
      name: '',
      code: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      lat: 28.6139,
      long: 77.2090,
      contactPerson: '',
      primaryPhone: '',
      secondaryPhone: '',
      email: '',
      geoFenceRadius: 100,
      active: true,
      operatingHours: {
        monday: { ...DEFAULT_HOURS },
        tuesday: { ...DEFAULT_HOURS },
        wednesday: { ...DEFAULT_HOURS },
        thursday: { ...DEFAULT_HOURS },
        friday: { ...DEFAULT_HOURS },
        saturday: { ...DEFAULT_HOURS },
        sunday: { start: '09:00', end: '18:00', closed: true },
      }
    }
  });

  const isInitialized = useRef(false);

  useEffect(() => {
    if (outlet && !isInitialized.current) {
      reset({
        ...outlet,
        secondaryPhone: outlet.secondaryPhone || '',
        operatingHours: outlet.operatingHours || {
          monday: { ...DEFAULT_HOURS },
          tuesday: { ...DEFAULT_HOURS },
          wednesday: { ...DEFAULT_HOURS },
          thursday: { ...DEFAULT_HOURS },
          friday: { ...DEFAULT_HOURS },
          saturday: { ...DEFAULT_HOURS },
          sunday: { start: '09:00', end: '18:00', closed: true },
        }
      });
      isInitialized.current = true;
    }
  }, [outlet, reset]);

   
  const active = watch('active');

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'operatingHours') {
          Object.entries(value as Record<string, any>).forEach(([day, hours]) => {
            formData.append(`operatingHours.${day}.start`, hours.start);
            formData.append(`operatingHours.${day}.end`, hours.end);
            if (hours.closed) formData.append(`operatingHours.${day}.closed`, 'on');
          });
        } else if (value !== undefined && value !== null) {
          formData.append(key, value.toString());
        }
      });

      let res;
      if (isNew) {
        res = await createOutletAction(formData);
      } else {
        res = await updateOutletAction(id, formData);
      }

      if (res.success) {
        toast.success(tToast('outletSaved'));
        router.push('/outlets');
      } else {
        toast.error(tToast('outletSaveFailed'));
      }
    } catch (err) {
      console.error(err);
      toast.error(tToast('errorSaving'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isNew && isLoading) {
    return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand-500" /></div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 animate-fade-in max-w-6xl mx-auto pb-12">
      {/* Header Section */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-8 px-4 sm:px-8 py-4 backdrop-blur-xl bg-white/80 border-b border-slate-200/60 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild className="rounded-full w-10 h-10 border-slate-200 bg-white hover:bg-slate-50 text-slate-600 shadow-sm shrink-0">
            <Link href="/outlets"><ArrowLeft className="rtl:rotate-180" size={18} /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Store className="w-6 h-6 text-brand-500" />
              {isNew ? 'Create Outlet' : 'Edit Outlet'}
            </h1>
            <p className="text-sm text-slate-500 font-medium mt-0.5">Manage details, location, and operations.</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-3 cursor-pointer group">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider group-hover:text-slate-700 transition-colors">Status:</span>
            <input 
              type="checkbox" 
              {...register('active')}
              className="sr-only peer"
            />
            <div className="w-12 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500 relative shadow-inner"></div>
            <span className={`text-sm font-bold ${active ? 'text-brand-600' : 'text-slate-500'}`}>{active ? 'Active' : 'Inactive'}</span>
          </label>
          <Button type="submit" disabled={isSubmitting} className="gap-2 rounded-full px-6 shadow-md hover:shadow-lg transition-all h-10 bg-brand-600 hover:bg-brand-700">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={18} />} 
            {isSubmitting ? 'Saving...' : 'Save Outlet'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-8">
          <Card className="rounded-3xl border-slate-200/60 shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
            <CardHeader className="bg-white/50 border-b border-slate-100/50 pb-4">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Info size={18} /></div>
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6 pt-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Outlet Name</label>
                <Input placeholder="e.g. Connaught Place" {...register('name')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.name && <p className="text-xs text-red-500 ms-1">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Outlet Code</label>
                <Input placeholder="e.g. DEL-CP-01" {...register('code')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.code && <p className="text-xs text-red-500 ms-1">{errors.code.message}</p>}
              </div>
              
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Address</label>
                <Input placeholder="Full street address" {...register('address')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.address && <p className="text-xs text-red-500 ms-1">{errors.address.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">City</label>
                <Input {...register('city')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.city && <p className="text-xs text-red-500 ms-1">{errors.city.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">State</label>
                <Input {...register('state')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.state && <p className="text-xs text-red-500 ms-1">{errors.state.message}</p>}
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Pincode</label>
                <Input {...register('pincode')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm w-full md:w-1/2" />
                {errors.pincode && <p className="text-xs text-red-500 ms-1">{errors.pincode.message}</p>}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-200/60 shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
            <CardHeader className="bg-white/50 border-b border-slate-100/50 pb-4">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><Phone size={18} /></div>
                Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6 pt-6">
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Contact Person</label>
                <Input {...register('contactPerson')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.contactPerson && <p className="text-xs text-red-500 ms-1">{errors.contactPerson.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Primary Phone</label>
                <Input {...register('primaryPhone')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.primaryPhone && <p className="text-xs text-red-500 ms-1">{errors.primaryPhone.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Secondary Phone <span className="lowercase font-normal text-slate-400">(Optional)</span></label>
                <Input {...register('secondaryPhone')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Email Address</label>
                <Input type="email" {...register('email')} className="rounded-xl h-11 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500/20 text-base shadow-sm" />
                {errors.email && <p className="text-xs text-red-500 ms-1">{errors.email.message}</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          <Card className="rounded-3xl border-slate-200/60 shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm flex flex-col">
            <CardHeader className="bg-white/50 border-b border-slate-100/50 pb-4 z-10 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-xl"><MapPin size={18} /></div>
                Location & Geo-Fence
              </CardTitle>
              {!isNew && outlet?.geoFenceStatus === 'Pending' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-orange-500 uppercase">Pending Verification</span>
                  <Button type="button" size="sm" variant="outline" className="text-green-600 hover:text-green-700 hover:bg-green-50" onClick={async () => {
                    await api.post(`/outlets/${id}/geofence/verify`, { status: 'Verified' });
                    toast.success('Geofence verified!');
                    window.location.reload();
                  }}>
                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={async () => {
                    await api.post(`/outlets/${id}/geofence/verify`, { status: 'Rejected' });
                    toast.success('Geofence rejected.');
                    window.location.reload();
                  }}>
                    <XCircle className="w-4 h-4 mr-1" /> Reject
                  </Button>
                </div>
              )}
              {!isNew && outlet?.geoFenceStatus === 'Verified' && (
                 <span className="text-xs font-bold text-green-500 uppercase flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Verified Geo-Fence</span>
              )}
            </CardHeader>
            <div className="p-6 pb-0 grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Latitude</label>
                <Input type="number" step="any" {...register('lat', { valueAsNumber: true })} className="rounded-xl h-10 bg-slate-50/50 shadow-sm" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Longitude</label>
                <Input type="number" step="any" {...register('long', { valueAsNumber: true })} className="rounded-xl h-10 bg-slate-50/50 shadow-sm" />
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ms-1">Radius (m)</label>
                <Input type="number" {...register('geoFenceRadius', { valueAsNumber: true })} className="rounded-xl h-10 bg-slate-50/50 shadow-sm" />
              </div>
            </div>
            <CardContent className="p-0 mt-6 flex-1 min-h-[300px] relative">
              <Controller
                name="lat"
                control={control}
                render={({ field: latField }) => (
                  <Controller
                    name="long"
                    control={control}
                    render={({ field: lngField }) => (
                      <div className="absolute inset-0">
                        <MapPicker 
                          lat={latField.value} 
                          lng={lngField.value} 
                          onChange={(lat, lng) => {
                            setValue('lat', lat);
                            setValue('long', lng);
                          }} 
                        />
                      </div>
                    )}
                  />
                )}
              />
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-200/60 shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
            <CardHeader className="bg-white/50 border-b border-slate-100/50 pb-4">
              <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Clock size={18} /></div>
                Operating Hours
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-3">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
                <div key={day} className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white hover:bg-slate-50/80 transition-colors rounded-2xl border border-slate-100 shadow-sm group">
                  <div className="flex items-center gap-3 w-28 shrink-0">
                    <label className="flex items-center cursor-pointer">
                      <input type="checkbox" {...register(`operatingHours.${day}.closed` as any)} className="peer sr-only" />
                      <div className="w-5 h-5 rounded border border-slate-300 bg-white peer-checked:bg-brand-500 peer-checked:border-brand-500 flex items-center justify-center transition-all shadow-sm">
                        <svg className="w-3.5 h-3.5 text-white scale-0 peer-checked:scale-100 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </div>
                    </label>
                    <span className="text-sm font-semibold text-slate-700 capitalize tracking-wide">{day.substring(0, 3)}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                    <Controller
                      control={control}
                      name={`operatingHours.${day}.start` as any}
                      render={({ field }) => (
                        <div className="relative flex-1">
                          <TimePicker 
                            value={field.value} 
                            onChange={field.onChange} 
                            className="[&_input]:bg-slate-50/50 [&_input]:h-10 [&_input]:rounded-xl [&_input]:border-slate-200 [&_input]:font-medium [&_input]:text-slate-700 [&_svg]:text-slate-400 group-hover:[&_input]:bg-white"
                          />
                        </div>
                      )}
                    />
                    <span className="text-slate-300 font-bold">-</span>
                    <Controller
                      control={control}
                      name={`operatingHours.${day}.end` as any}
                      render={({ field }) => (
                        <div className="relative flex-1">
                          <TimePicker 
                            value={field.value} 
                            onChange={field.onChange} 
                            className="[&_input]:bg-slate-50/50 [&_input]:h-10 [&_input]:rounded-xl [&_input]:border-slate-200 [&_input]:font-medium [&_input]:text-slate-700 [&_svg]:text-slate-400 group-hover:[&_input]:bg-white"
                          />
                        </div>
                      )}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}

