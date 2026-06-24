'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Loader2 } from 'lucide-react';
import { addVendorTechnicianAction, updateVendorTechnicianAction } from '@/actions/vendor-technicians';
import { toast } from 'sonner';

interface Props {
  mode: 'add' | 'edit';
  technician?: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
  };
}

export function VendorTechnicianModal({ mode, technician }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    
    try {
      let res;
      if (mode === 'add') {
        res = await addVendorTechnicianAction(formData);
      } else {
        res = await updateVendorTechnicianAction(technician!.id, formData);
      }

      if (res.success) {
        toast.success(mode === 'add' ? 'Technician added successfully' : 'Technician updated successfully');
        setIsOpen(false);
      } else {
        toast.error(res.error || 'Operation failed');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {mode === 'add' ? (
        <Button onClick={() => setIsOpen(true)} className="rounded-xl shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Add Technician
        </Button>
      ) : (
        <Button onClick={() => setIsOpen(true)} variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-500 hover:text-brand-600">
          <Pencil className="h-4 w-4" />
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{mode === 'add' ? 'Add External Technician' : 'Edit Technician'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-slate-700">Full Name *</label>
              <Input id="name" name="name" defaultValue={technician?.name} required placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <label htmlFor="phone" className="text-sm font-medium text-slate-700">Phone Number *</label>
              <Input id="phone" name="phone" required defaultValue={technician?.phone || ''} placeholder="+91 9876543210" />
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-slate-700">Email Address</label>
              <Input id="email" name="email" type="email" defaultValue={technician?.email || ''} placeholder="john@example.com" />
            </div>
            
            <div className="pt-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'add' ? 'Add Technician' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
