'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Globe, Check } from 'lucide-react';
import { startTransition } from 'react';
import { cn } from '@/lib/utils';

const languages = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو' },
];

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const onSelectChange = (nextLocale: string) => {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  const currentLang = languages.find(l => l.code === locale) || languages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-300 transition-all text-slate-700 hover:text-brand-700 outline-none focus:ring-2 focus:ring-brand-500/20 group cursor-pointer">
        <Globe className="w-5 h-5 text-brand-500 group-hover:rotate-12 transition-transform duration-300" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" sideOffset={12} className="w-[160px] p-2 rounded-2xl border-slate-100 shadow-xl shadow-brand-900/5 bg-white/95 backdrop-blur-xl">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => onSelectChange(lang.code)}
            className={cn(
              "flex items-center justify-between rounded-xl px-3 py-2.5 cursor-pointer transition-colors mb-1 last:mb-0 text-sm font-medium",
              locale === lang.code 
                ? "bg-brand-50 text-brand-700 focus:bg-brand-100 focus:text-brand-800" 
                : "text-slate-600 focus:bg-slate-50 focus:text-slate-900"
            )}
          >
            <div className="flex flex-col gap-0.5">
              <span>{lang.nativeName}</span>
              <span className="text-[10px] text-slate-400 font-normal">{lang.name}</span>
            </div>
            {locale === lang.code && <Check className="w-4 h-4 text-brand-600" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
