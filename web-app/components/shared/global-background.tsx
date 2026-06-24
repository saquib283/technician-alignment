'use client';

import { useEffect, useState } from 'react';

const SUBTLE_GRADIENTS = [
  { bg: 'from-purple-50/50 via-fuchsia-50/20', blob1: 'bg-purple-200/10', blob2: 'bg-fuchsia-200/10' },
  { bg: 'from-blue-50/50 via-cyan-50/20', blob1: 'bg-blue-200/10', blob2: 'bg-cyan-200/10' },
  { bg: 'from-emerald-50/50 via-teal-50/20', blob1: 'bg-emerald-200/10', blob2: 'bg-teal-200/10' },
  { bg: 'from-orange-50/50 via-amber-50/20', blob1: 'bg-orange-200/10', blob2: 'bg-amber-200/10' },
  { bg: 'from-rose-50/50 via-pink-50/20', blob1: 'bg-rose-200/10', blob2: 'bg-pink-200/10' },
  { bg: 'from-slate-100/50 via-slate-50/20', blob1: 'bg-slate-200/10', blob2: 'bg-slate-300/10' },
];

export function GlobalBackground() {
  const [theme, setTheme] = useState(SUBTLE_GRADIENTS[0]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Pick a random subtle theme on mount
    const randomTheme = SUBTLE_GRADIENTS[Math.floor(Math.random() * SUBTLE_GRADIENTS.length)];
     
    setTheme(randomTheme);
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <>
        {/* Placeholder to prevent layout shift before hydration */}
        <div className="fixed top-0 start-0 w-full h-[600px] bg-gradient-to-b from-slate-50/50 to-transparent pointer-events-none z-0" />
      </>
    );
  }

  return (
    <>
      <div className={`fixed top-0 start-0 w-full h-[600px] bg-gradient-to-b ${theme.bg} to-transparent pointer-events-none z-0 transition-colors duration-1000`} />
      <div className={`fixed top-[-10%] start-[-5%] w-[40%] h-[400px] ${theme.blob1} blur-[120px] rounded-full pointer-events-none z-0 transition-colors duration-1000`} />
      <div className={`fixed top-[10%] end-[-5%] w-[30%] h-[300px] ${theme.blob2} blur-[100px] rounded-full pointer-events-none z-0 transition-colors duration-1000`} />
    </>
  );
}
