'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Briefcase, User } from 'lucide-react';
import { motion } from 'framer-motion';

export function MobileBottomNav() {
  const pathname = usePathname();

  const navItems = [
    {
      label: 'Home',
      icon: Home,
      href: '/external-tech/dashboard',
      match: (path: string) => path === '/external-tech/dashboard' || path === '/external-tech',
    },
    {
      label: 'My Jobs',
      icon: Briefcase,
      href: '/external-tech/jobs',
      match: (path: string) => path.startsWith('/external-tech/jobs'),
    },
    {
      label: 'Profile',
      icon: User,
      href: '/external-tech/profile', // Even if it doesn't exist yet, standard for apps
      match: (path: string) => path.startsWith('/external-tech/profile'),
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-slate-200/50 pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.03)] md:hidden">
      <div className="flex items-center justify-around px-2 h-16">
        {navItems.map((item) => {
          const isActive = item.match(pathname);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center w-full h-full text-slate-500 hover:text-brand-600 transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-indicator"
                  className="absolute top-0 w-8 h-1 bg-brand-500 rounded-b-full"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <Icon 
                size={22} 
                strokeWidth={isActive ? 2.5 : 2} 
                className={`mb-1 transition-all duration-300 ${isActive ? 'text-brand-600 scale-110' : 'text-slate-400'}`} 
              />
              <span className={`text-[10px] font-semibold transition-colors ${isActive ? 'text-brand-600' : 'text-slate-500'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
