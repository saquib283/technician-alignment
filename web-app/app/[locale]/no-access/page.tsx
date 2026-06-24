import { Smartphone } from 'lucide-react';
import Link from 'next/link';

export default function NoAccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md text-center space-y-6">
        <div className="mx-auto w-20 h-20 bg-brand-50 rounded-2xl flex items-center justify-center">
          <Smartphone className="w-10 h-10 text-brand-600" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Mobile App Required
        </h1>
        <p className="text-slate-600 leading-relaxed">
          This web portal is designed for Admin, Operations, and Outlet staff. 
          As an Internal Technician, please use the <strong>Mystery Rooms Technician</strong> mobile app 
          to receive and manage your assigned jobs.
        </p>
        <div className="pt-4">
          <Link
            href="/login"
            className="text-sm text-brand-600 hover:text-brand-700 font-medium underline underline-offset-4"
          >
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
