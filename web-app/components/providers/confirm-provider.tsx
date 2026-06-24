'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [resolver, setResolver] = useState<{ resolve: (value: boolean) => void } | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setOptions(opts);
    setIsOpen(true);
    return new Promise<boolean>((resolve) => {
      setResolver({ resolve });
    });
  }, []);

  const handleConfirm = () => {
    if (resolver) resolver.resolve(true);
    setIsOpen(false);
  };

  const handleCancel = () => {
    if (resolver) resolver.resolve(false);
    setIsOpen(false);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      
      <Dialog open={isOpen} onOpenChange={(open) => {
        if (!open) handleCancel();
      }}>
        {options && (
          <DialogContent className="sm:max-w-[450px] rounded-[1.5rem] p-0 overflow-hidden border-0 shadow-2xl">
            <div className={`${options.destructive !== false ? 'bg-red-50/50 border-b border-red-100' : 'bg-slate-50/50 border-b border-slate-100'} p-6`}>
              <DialogTitle className={`flex items-center gap-2.5 ${options.destructive !== false ? 'text-red-700' : 'text-slate-900'} text-lg font-extrabold`}>
                {options.destructive !== false && <AlertTriangle className="text-red-500 w-5 h-5" />}
                {options.title}
              </DialogTitle>
            </div>
            
            <div className="p-6 bg-white">
              <DialogDescription className="text-slate-600 font-medium text-sm">
                {options.description}
              </DialogDescription>
            </div>
            
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <Button variant="ghost" className="font-bold text-slate-600 hover:text-slate-900" onClick={handleCancel}>
                {options.cancelText || 'Cancel'}
              </Button>
              <Button 
                className={options.destructive !== false ? "bg-red-600 hover:bg-red-700 text-white font-bold shadow-sm" : "bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-sm"}
                onClick={handleConfirm}
              >
                {options.confirmText || 'Confirm'}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (context === undefined) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context.confirm;
}
