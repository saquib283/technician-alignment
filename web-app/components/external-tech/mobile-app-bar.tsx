'use client';

import { Bell } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function MobileAppBar({ userName }: { userName: string }) {
  return (
    <div className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl border-b border-slate-200/50">
      <div className="flex items-center justify-between px-4 h-16 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full overflow-hidden bg-brand-100 flex items-center justify-center shrink-0 border border-brand-200 shadow-sm">
            {/* If we had a real avatar we'd use it here, fallback to initial */}
            <span className="text-sm font-bold text-brand-700">{userName.charAt(0).toUpperCase()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Welcome</span>
            <span className="text-sm font-bold text-slate-800 leading-tight truncate max-w-[150px]">{userName}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="relative p-2 text-slate-400 hover:text-brand-600 transition-colors">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white"></span>
          </button>
        </div>
      </div>
    </div>
  );
}
