import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { Users } from 'lucide-react';
import { TechnicianDetailsSheet } from './components/technician-details-sheet';

export default async function VendorTechniciansPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    redirect('/login');
  }

  const technicians = await prisma.externalTechnician.findMany({
    where: { vendorId: session.user.vendorId },
    orderBy: { createdAt: 'desc' },
    include: {
      job: { include: { outlet: { select: { name: true, city: true } } } },
      user: { 
        include: { 
          assignedJobs: { 
            include: { outlet: { select: { name: true, city: true } } },
            orderBy: { createdAt: 'desc' }
          } 
        } 
      }
    }
  });

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto py-8 space-y-8 px-4 sm:px-6 animate-fade-in">
      {/* HEADER */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
              <Users size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">External Technicians</h1>
              <p className="text-slate-500 text-sm mt-1">Manage your team of external technicians</p>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse min-w-[600px]">
            <thead className="bg-slate-50/90 border-b border-slate-200/60">
              <tr>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">Name</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">Phone</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">Email</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {technicians.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500 text-sm font-medium">
                    No technicians found. Contact operations to add your team members.
                  </td>
                </tr>
              )}
              {technicians.map((tech) => (
                <tr key={tech.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-semibold text-slate-900 text-sm">{tech.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{tech.workSpecialization || 'No specialization'}</p>
                  </td>
                  <td className="py-4 px-6 text-sm text-slate-600">{tech.phone || '-'}</td>
                  <td className="py-4 px-6 text-sm text-slate-600">{tech.email || '-'}</td>
                  <td className="py-4 px-6 text-end">
                    <TechnicianDetailsSheet technician={tech} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
