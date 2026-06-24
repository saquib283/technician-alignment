'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Eye, UserCircle2, Briefcase, Phone, Mail, MapPin, Building, Info, FileText } from 'lucide-react';
import { format } from 'date-fns';

interface JobData {
  id: string;
  description: string;
  state: string;
  createdAt: string;
  outlet: {
    name: string;
    city: string | null;
  } | null;
}

interface TechnicianDetailsSheetProps {
  technician: any;
}

export function TechnicianDetailsSheet({ technician }: TechnicianDetailsSheetProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Collect all jobs from the one-to-one link and the user account link
  const jobs: JobData[] = [];
  if (technician.job) {
    jobs.push(technician.job);
  }
  if (technician.user?.assignedJobs) {
    technician.user.assignedJobs.forEach((j: any) => {
      // Avoid duplicates just in case
      if (!jobs.find(existing => existing.id === j.id)) {
        jobs.push(j);
      }
    });
  }

  // Sort by date descending
  jobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger render={
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400 hover:text-brand-600" />
      }>
        <Eye className="h-4 w-4" />
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0 border-l-0 sm:border-l border-slate-200">
        <div className="bg-brand-50/50 p-6 border-b border-brand-100">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-3">
              <div className="p-2.5 bg-brand-100 text-brand-600 rounded-xl">
                <UserCircle2 className="h-6 w-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold font-heading text-slate-900 tracking-tight leading-tight">{technician.name}</span>
                <span className="text-sm font-medium text-slate-500 mt-0.5">
                  {technician.isVerified ? (
                    <span className="text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider">Verified</span>
                  ) : (
                    <span className="text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider">Unverified</span>
                  )}
                </span>
              </div>
            </SheetTitle>
          </SheetHeader>
        </div>

        <div className="p-6 space-y-8">
          {/* Contact Details */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Info className="h-4 w-4" /> Contact Information
            </h3>
            <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-4 shadow-sm">
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Primary Phone</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.phone || '-'}</p>
                </div>
              </div>
              
              {technician.alternateContact && (
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Alt Contact</p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.alternateContact}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Email Address</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.email || '-'}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Professional Details */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Briefcase className="h-4 w-4" /> Professional Details
            </h3>
            <div className="bg-white rounded-xl border border-slate-200/60 p-4 space-y-4 shadow-sm">
              <div className="flex items-start gap-3">
                <Building className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Company</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.companyName || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Briefcase className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Specialization</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.workSpecialization || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Address</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{technician.address || '-'}</p>
                </div>
              </div>
            </div>
          </section>

          {/* ID Details */}
          {(technician.idType || technician.idNumber) && (
            <section>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <FileText className="h-4 w-4" /> Identification
              </h3>
              <div className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center justify-between shadow-sm">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{technician.idType || 'ID Document'}</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5 tracking-widest">{technician.idNumber || 'Not provided'}</p>
                </div>
              </div>
            </section>
          )}

          {/* Job History */}
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Briefcase className="h-4 w-4" /> Job History ({jobs.length})
            </h3>
            
            {jobs.length === 0 ? (
              <div className="bg-slate-50 rounded-xl border border-slate-200/60 p-8 text-center shadow-sm">
                <p className="text-sm font-medium text-slate-500">No jobs assigned yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div key={job.id} className="bg-white rounded-xl border border-slate-200/60 p-4 shadow-sm hover:border-slate-300 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-semibold text-slate-900 text-sm">{job.outlet?.name || 'Unknown Outlet'}</div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        job.state === 'Completed' ? 'bg-emerald-50 text-emerald-600' :
                        job.state === 'Cancelled' ? 'bg-rose-50 text-rose-600' :
                        'bg-blue-50 text-blue-600'
                      }`}>
                        {job.state}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3 leading-relaxed">{job.description}</p>
                    <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      {format(new Date(job.createdAt), 'MMM d, yyyy • h:mm a')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
