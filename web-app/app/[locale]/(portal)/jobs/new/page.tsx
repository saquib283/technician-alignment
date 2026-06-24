'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { OutletJobForm } from '../components/outlet-job-form';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Briefcase } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function NewJobPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirect if not outlet
  useEffect(() => {
    if (status === 'unauthenticated' || (status === 'authenticated' && session?.user?.role !== 'outlet')) {
      const locale = window.location.pathname.split('/')[1] || 'en';
      router.push(`/${locale}/jobs`);
    }
  }, [session, status, router]);

  if (status === 'loading' || session?.user?.role !== 'outlet') {
    return null; // or a loading spinner
  }

  const handleSuccess = () => {
    const locale = window.location.pathname.split('/')[1] || 'en';
    router.push(`/${locale}/jobs`);
  };

  return (
    <div className="h-full flex flex-col items-center justify-start py-12 px-4 sm:px-6 w-full animate-fade-in bg-slate-50 overflow-y-auto relative z-0">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-brand-400/20 rounded-full blur-[100px] opacity-50 -z-10 pointer-events-none mix-blend-multiply" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-amber-400/10 rounded-full blur-[120px] opacity-50 -z-10 pointer-events-none mix-blend-multiply" />

      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Back Button */}
        <div>
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="text-slate-500 hover:text-slate-900 -ml-4 hover:bg-slate-200/50 transition-colors group"
          >
            <ChevronLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Job Board
          </Button>
        </div>

        {/* Form Card */}
        <Card className="border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[2rem] bg-white/80 backdrop-blur-2xl overflow-hidden">
          <CardHeader className="bg-white/40 border-b border-slate-100/50 pb-6 px-8 pt-8 relative">
            <div className="flex items-center gap-4 mb-2">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 shadow-sm border border-brand-200/50 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent opacity-0 group-hover:opacity-100 group-hover:translate-x-full transition-all duration-700 ease-in-out" />
                <Briefcase size={24} className="relative z-10" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">
                  Create a New Job
                </CardTitle>
                <p className="text-sm text-slate-500 font-medium mt-1">
                  Dispatch an assignment to a vendor or an external technician.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8 sm:p-10 bg-white/30">
            <OutletJobForm onSuccess={handleSuccess} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
