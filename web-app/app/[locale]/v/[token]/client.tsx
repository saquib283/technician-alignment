'use client';

import React, { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  token: string;
  vendorName: string;
}

export function VendorLoginClient({ token, vendorName }: Props) {
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const authenticate = async () => {
      try {
        const result = await signIn('vendor-token', {
          token,
          redirect: false,
        });

        if (result?.error) {
          if (mounted) setError(true);
        } else {
          // Redirect securely to the vendor dashboard upon successful sign in
          window.location.href = '/vendor/dashboard';
        }
      } catch (err) {
        if (mounted) setError(true);
      }
    };

    authenticate();

    return () => {
      mounted = false;
    };
  }, [token]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-slate-50">
        <div className="bg-white p-8 rounded-3xl border border-red-100 shadow-xl max-w-sm w-full">
          <h1 className="text-2xl font-bold text-slate-900">Authentication Failed</h1>
          <p className="text-slate-500 mt-2">We could not sign you in. Please request a new link.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center bg-brand-50">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white p-10 rounded-[2rem] shadow-2xl max-w-md w-full border border-brand-100"
      >
        <Loader2 className="w-12 h-12 animate-spin text-brand-600 mx-auto mb-6" />
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Welcome, {vendorName}</h1>
        <p className="text-slate-500 font-medium">Securing your portal access...</p>
      </motion.div>
    </div>
  );
}
