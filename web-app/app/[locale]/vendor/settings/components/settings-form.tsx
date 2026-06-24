'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { updateVendorAction } from '@/actions/vendors';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  vendor: {
    id: string;
    name: string;
    contactPerson: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    gstNumber: string | null;
    active: boolean;
  };
}

export function VendorSettingsForm({ vendor }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append('active', vendor.active.toString()); // Preserve active status
    
    try {
      const res = await updateVendorAction(vendor.id, formData);
      if (res.success) {
        toast.success('Company profile updated successfully');
      } else {
        toast.error(res.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium text-slate-700">Company Name *</label>
          <Input id="name" name="name" defaultValue={vendor.name} required />
        </div>
        
        <div className="space-y-2">
          <label htmlFor="contactPerson" className="text-sm font-medium text-slate-700">Contact Person</label>
          <Input id="contactPerson" name="contactPerson" defaultValue={vendor.contactPerson || ''} />
        </div>

        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-slate-700">Email Address</label>
          <Input id="email" name="email" type="email" defaultValue={vendor.email || ''} />
        </div>

        <div className="space-y-2">
          <label htmlFor="phone" className="text-sm font-medium text-slate-700">Phone Number</label>
          <Input id="phone" name="phone" defaultValue={vendor.phone || ''} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label htmlFor="address" className="text-sm font-medium text-slate-700">Company Address</label>
          <Input id="address" name="address" defaultValue={vendor.address || ''} />
        </div>

        <div className="space-y-2">
          <label htmlFor="gstNumber" className="text-sm font-medium text-slate-700">GST Number / Tax ID</label>
          <Input id="gstNumber" name="gstNumber" defaultValue={vendor.gstNumber || ''} />
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100 flex justify-end">
        <Button type="submit" disabled={isLoading} className="rounded-xl px-8 shadow-sm">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Changes
        </Button>
      </div>
    </form>
  );
}
