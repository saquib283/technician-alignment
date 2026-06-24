import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "../globals.css";
import Providers from "@/components/providers";
import { cn } from "@/lib/utils";
import { Toaster } from 'sonner';
import {NextIntlClientProvider} from 'next-intl';
import {getMessages, setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import { notFound } from "next/navigation";
import { auth } from '@/lib/auth';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans' });
const outfit = Outfit({ subsets: ["latin"], variable: '--font-heading' });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: '--font-nastaliq', weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Mystery Rooms - FSM Portal",
  description: "Field Service Management Portal for Mystery Rooms",
  icons: {
    icon: '/app_logo.png',
  },
};

export const viewport = {
  colorScheme: 'light',
};

export default async function RootLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const session = await auth();

  return (
    <html lang={locale} className={`${jakarta.variable} ${outfit.variable} ${nastaliq.variable}`} dir={locale === 'ur' ? 'rtl' : 'ltr'}>
      <body className={cn("antialiased", locale === 'ur' ? 'font-nastaliq text-lg leading-relaxed' : 'font-sans')}>
        <NextIntlClientProvider messages={messages}>
          <Providers session={session}>
            {children}
          </Providers>
          <Toaster 
            richColors 
            position={locale === 'ur' ? 'top-left' : 'top-right'} 
            dir={locale === 'ur' ? 'rtl' : 'ltr'}
            toastOptions={{
              className: locale === 'ur' ? 'font-nastaliq text-lg leading-relaxed' : 'font-sans'
            }}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
