import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Technician Registration | Mystery Rooms',
};

export default function ExternalRegistrationLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 selection:bg-brand-500/30 selection:text-brand-900">
      {children}
    </div>
  );
}
