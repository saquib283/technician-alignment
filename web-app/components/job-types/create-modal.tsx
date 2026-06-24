"use client";

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateJobTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newJobType: any) => void;
}

interface FormValues {
  name: string;
  description: string;
}

export function CreateJobTypeModal({ open, onOpenChange, onSuccess }: CreateJobTypeModalProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');

  const { register, handleSubmit, control, reset, formState: { isSubmitting, errors } } = useForm<FormValues>({
    defaultValues: {
      name: '',
      description: '',
    }
  });

  const mutation = useMutation({
    mutationFn: (data: FormValues) => api.post('/job-types', data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['job-types'] });
      reset();
      onOpenChange(false);
      setError('');
      if (onSuccess) {
        onSuccess(data);
      }
    },
    onError: (err: any) => {
      setError(err.message || 'Failed to create job type');
    }
  });

  const onSubmit = async (data: FormValues) => {
    setError('');
    await mutation.mutateAsync(data).catch(() => {});
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden border-0 shadow-2xl bg-white/95 backdrop-blur-md">
        <div className="absolute top-0 start-0 w-full h-2 bg-gradient-to-r from-brand-500 to-blue-500" />
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="text-2xl font-bold text-slate-900">Create New Job Type</DialogTitle>
            <DialogDescription className="text-slate-500 text-sm mt-1">
              Define a new category of service and configure which roles are allowed to execute it.
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 py-2 space-y-6">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold text-slate-700">Job Type Name</Label>
                <Input 
                  id="name" 
                  placeholder="e.g. Electrical Maintenance" 
                  className="border-slate-200 focus-visible:ring-brand-500"
                  {...register('name', { required: 'Name is required' })}
                />
                {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-semibold text-slate-700">Description</Label>
                <Textarea 
                  id="description" 
                  placeholder="Describe the scope of work for this job type..." 
                  className="border-slate-200 focus-visible:ring-brand-500 min-h-[80px] resize-none"
                  {...register('description', { required: 'Description is required' })}
                />
                {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 pt-4 bg-slate-50 border-t border-slate-100 rounded-b-lg flex gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white" disabled={isSubmitting}>
              {isSubmitting ? (
                <><Loader2 className="me-2 h-4 w-4 animate-spin" /> Creating...</>
              ) : (
                "Create Job Type"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
