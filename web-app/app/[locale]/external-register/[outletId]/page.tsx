import { ExternalRegistrationClient } from './client';
import { getOutletForRegistration } from '@/actions/external-register';
import { AlertCircle, Building2 } from 'lucide-react';

export default async function ExternalRegistrationPage({ params }: { params: Promise<{ outletId: string }> }) {
  const { outletId } = await params;
  const result = await getOutletForRegistration(outletId);

  if (!result.success || !result.outlet) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-slate-50">
        <div className="bg-white shadow-xl p-8 rounded-3xl max-w-sm w-full border border-red-100">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900">Invalid QR Code</h1>
          <p className="text-slate-500 mt-2">This outlet registration link is not valid. Please scan a valid QR code at the outlet.</p>
        </div>
      </div>
    );
  }

  return <ExternalRegistrationClient outlet={result.outlet} />;
}
