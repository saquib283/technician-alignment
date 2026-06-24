import { getExternalJobByToken } from '@/lib/db/external';
import { VendorPortalClient } from './client';
import { AlertCircle } from 'lucide-react';

export default async function VendorPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await getExternalJobByToken(token);

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-slate-50">
        <div className="bg-white p-8 rounded-3xl border border-red-100 shadow-xl max-w-sm w-full">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900">Invalid Link</h1>
          <p className="text-slate-500 mt-2">This job portal link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  return <VendorPortalClient token={token} initialRecord={record} />;
}
