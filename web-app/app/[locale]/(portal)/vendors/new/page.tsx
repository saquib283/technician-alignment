'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Building2, User, Phone, Mail, MapPin, Loader2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createVendorAction } from '@/actions/vendors';
import { toast } from 'sonner';

export default function NewVendorPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    formData.append('active', 'true');
    
    try {
      const result = await createVendorAction(formData);
      if (result.success) {
        toast.success('Vendor created successfully');
        router.push('/vendors');
      } else {
        toast.error(result.error || 'Failed to create vendor');
        setIsSubmitting(false);
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-12 animate-fade-in">
      <div className="mb-6 flex items-center gap-4">
        <Link href="/vendors">
          <Button variant="outline" size="icon" className="rounded-xl h-10 w-10 border-slate-200">
            <ArrowLeft size={18} className="text-slate-600" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add New Vendor</h1>
          <p className="text-slate-500 text-sm">Register a new external vendor organization</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 md:p-8 space-y-8">
          
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Building2 size={16} /> Company Details
            </h3>
            
            <div className="space-y-2">
              <Label htmlFor="name">Company Name *</Label>
              <Input 
                id="name" 
                name="name" 
                placeholder="Enter vendor company name" 
                required 
                className="h-11"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="contactPerson" className="flex items-center gap-1.5"><User size={14} className="text-slate-400"/> Contact Person</Label>
                <Input 
                  id="contactPerson" 
                  name="contactPerson" 
                  placeholder="Primary contact name" 
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-1.5"><Phone size={14} className="text-slate-400"/> Phone Number</Label>
                <Input 
                  id="phone" 
                  name="phone" 
                  placeholder="Contact phone" 
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-1.5"><Mail size={14} className="text-slate-400"/> Email Address</Label>
                <Input 
                  id="email" 
                  name="email" 
                  type="email"
                  placeholder="company@example.com" 
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center gap-1.5"><MapPin size={14} className="text-slate-400"/> Address</Label>
                <Input 
                  id="address" 
                  name="address" 
                  placeholder="Full business address" 
                  className="h-11"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gstNumber" className="flex items-center gap-1.5">GST / Tax Number</Label>
              <Input 
                id="gstNumber" 
                name="gstNumber" 
                placeholder="e.g. 27AABCU9603R1ZM" 
                className="h-11"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-50 p-6 flex justify-end gap-3 border-t border-slate-100">
          <Link href="/vendors">
            <Button type="button" variant="outline" className="h-11 px-6 rounded-xl">Cancel</Button>
          </Link>
          <Button type="submit" className="h-11 px-8 rounded-xl bg-brand-600 hover:bg-brand-700" disabled={isSubmitting}>
            {isSubmitting ? (
              <><Loader2 size={16} className="animate-spin me-2" /> Saving...</>
            ) : (
              'Create Vendor'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
