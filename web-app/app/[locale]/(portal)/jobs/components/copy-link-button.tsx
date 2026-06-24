'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface CopyLinkButtonProps {
  text: string;
  label: string;
  successMessage: string;
}

export function CopyLinkButton({ text, label, successMessage }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(successMessage);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy link');
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="w-full text-purple-750 border-purple-200 hover:bg-purple-50 text-xs h-9 rounded-xl shadow-sm transition-all active:scale-[0.98] cursor-pointer"
      onClick={handleCopy}
    >
      {copied ? <Check size={12} className="me-1.5" /> : <Copy size={12} className="me-1.5" />}
      {label}
    </Button>
  );
}
