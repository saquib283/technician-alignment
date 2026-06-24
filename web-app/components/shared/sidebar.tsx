'use client';

import { Role } from '@/types';
import { usePathname } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  LayoutDashboard,
  MapPin,
  Users,
  Settings,
  FileText,
  Briefcase,
  ClipboardList,
  BarChart3,
  LogOut,
  Menu,
  X,
  Calendar,
  Map,
  Wrench,
  Building2,
  Inbox,
  Radio,
  Shield,
  Send,
  QrCode,
  PlusCircle,
  UserPlus,
  GitMerge,
  BarChart2,
  AlertCircle,
  Receipt,
  type LucideIcon
} from 'lucide-react';
import { logoutAction } from '@/actions/auth';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavSection {
  title: string;
  links: NavLink[];
}

interface SidebarProps {
  user: {
    name: string;
    role: Role;
  };
}

export function Sidebar({ user }: SidebarProps) {
  const role = user.role;
  const roleDisplay = role.replace('_', ' ').toUpperCase();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const locale = useLocale();
  const t = useTranslations('Sidebar');

  const getSectionsForRole = (role: Role): NavSection[] => {
    switch (role) {
      case 'outlet':
        return [
          {
            title: t('My Outlet'),
            links: [
              { href: '/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
              { href: '/jobs', label: t('My Jobs'), icon: Briefcase },
            ]
          },
          {
            title: t('External Techs'),
            links: [
              { href: '/vendors', label: t('Vendors') || 'Vendors', icon: Building2 },
              { href: '/amc', label: t('AMC Contracts') || 'AMC Contracts', icon: FileText },
            ]
          },
        ];
      case 'operations':
        return [
          {
            title: t('Overview'),
            links: [
              { href: '/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
            ]
          },
          {
            title: t('Dispatch Center'),
            links: [
              { href: '/service-requests', label: t('Ticket Center') || 'Dispatch Center', icon: ClipboardList },
              { href: '/jobs', label: t('Job Board'), icon: Briefcase },
              { href: '/schedules', label: t('Schedule'), icon: Calendar },
              { href: '/tracking', label: t('Live Map'), icon: Radio },
              { href: '/tracking/heatmap', label: t('Heatmap') || 'Heatmap', icon: MapPin },
              { href: '/admin/analytics/benchmarks', label: t('Benchmarks') || 'Benchmarks', icon: BarChart2 },
              { href: '/admin/analytics/fatigue', label: t('Fatigue Risk') || 'Fatigue Risk', icon: AlertCircle },
            ]
          },
          {
            title: t('Inbox'),
            links: [
              { href: '/vendors', label: t('Vendors') || 'Vendors', icon: Building2 },
              { href: '/external-techs', label: t('External Techs') || 'External Techs', icon: Wrench },
              { href: '/amc', label: t('AMC Contracts') || 'AMC Contracts', icon: FileText },
            ]
          },
          {
            title: t('Analytics'),
            links: [
              { href: '/reports', label: t('Reports'), icon: BarChart3 },
            ]
          },
        ];
      case 'vendor':
        return [
          {
            title: t('Overview'),
            links: [
              { href: '/vendor/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
            ]
          },
          {
            title: t('Operations'),
            links: [
              { href: '/vendor/jobs', label: t('Assigned Jobs'), icon: Briefcase },
              { href: '/vendor/amc', label: t('AMC Contracts') || 'AMC Contracts', icon: FileText },
            ]
          },
          {
            title: t('Billing'),
            links: [
              { href: '/vendor/invoices', label: t('Invoices'), icon: FileText },
            ]
          },

        ];
      case 'hr':
        return [
          {
            title: t('Overview'),
            links: [
              { href: '/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
            ]
          },
          {
            title: 'Payroll',
            links: [
              { href: '/hr/payroll', label: 'Payroll & Attendance', icon: FileText },
            ]
          },
        ];
      case 'external_technician':
        return [
          {
            title: t('Overview'),
            links: [
              { href: '/external-tech/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
            ]
          },
          {
            title: t('Operations'),
            links: [
              { href: '/external-tech/jobs', label: t('My Jobs'), icon: Briefcase },
            ]
          },
        ];
      case 'admin':
      case 'sub_admin':
      default:
        return [
          {
            title: t('Overview'),
            links: [
              { href: '/dashboard', label: t('Dashboard'), icon: LayoutDashboard },
            ]
          },
          {
            title: t('Management'),
            links: [
              { href: '/users', label: t('Users & Technicians'), icon: Users },
              { href: '/outlets', label: t('Outlets'), icon: Building2 },
            ]
          },
          {
            title: t('Operations'),
            links: [
              { href: '/service-requests', label: t('Ticket Center') || 'Dispatch Center', icon: ClipboardList },
              { href: '/jobs', label: t('Job Board'), icon: Briefcase },
              { href: '/schedules', label: t('Schedule'), icon: Calendar },
              { href: '/tracking', label: t('Live Map'), icon: Radio },
              { href: '/tracking/heatmap', label: t('Heatmap') || 'Heatmap', icon: MapPin },
              { href: '/admin/analytics/benchmarks', label: t('Benchmarks') || 'Benchmarks', icon: BarChart2 },
              { href: '/admin/analytics/fatigue', label: t('Fatigue Risk') || 'Fatigue Risk', icon: AlertCircle },
              { href: '/admin/expenses', label: t('Expenses') || 'Expenses', icon: Receipt },
            ]
          },
          {
            title: t('External Techs'),
            links: [
              { href: '/vendors', label: t('Vendors') || 'Vendors', icon: Building2 },
              { href: '/external-techs', label: t('External Techs') || 'External Techs', icon: Wrench },
              { href: '/amc', label: t('AMC Contracts') || 'AMC Contracts', icon: FileText },
            ]
          },
          {
            title: t('Configuration'),
            links: [
              { href: '/job-types', label: t('Job Types'), icon: FileText },
              { href: '/reports', label: t('Reports'), icon: BarChart3 },
              ...(role === 'admin' ? [
                { href: '/settings', label: t('Settings'), icon: Settings },
                { href: '/audit-logs', label: t('Audit Logs'), icon: Shield },
              ] : []),
            ]
          },
        ];
    }
  };

  const sections = getSectionsForRole(role);

  return (
    <>
      {/* Mobile Toggle */}
      <button
        className="fixed top-4 start-4 z-50 md:hidden p-2.5 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl text-slate-700 shadow-lg shadow-slate-200/50 hover:bg-white transition-all active:scale-95"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={18} strokeWidth={2} /> : <Menu size={18} strokeWidth={2} />}
      </button>

      {/* Sidebar Overlay for Mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 start-0 z-40 w-[260px] bg-white/95 backdrop-blur-xl border-e border-slate-200/80 flex flex-col transition-transform duration-300 md:translate-x-0 md:rtl:translate-x-0 shadow-xl shadow-slate-200/20",
        isOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"
      )}>
        {/* ── Brand Header ── */}
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <Image src="/mysterylogo.png" alt="Mystery Rooms" width={140} height={46} className="object-contain w-auto h-auto" priority />
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {(() => {
            const allLinks = sections.flatMap(s => s.links);
            const longestMatch = allLinks.reduce((longest, l) => {
              if ((pathname === l.href || pathname.startsWith(l.href + '/')) && l.href.length > longest.length) {
                return l.href;
              }
              return longest;
            }, '');

            return sections.map((section, idx) => (
              <div key={section.title} className={cn("space-y-0.5", idx > 0 && "mt-5 pt-4 border-t border-slate-100/80")}>
                <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-[0.08em] mb-2">
                  {section.title}
                </h3>
                {section.links.map((link) => {
                  const isActive = longestMatch === link.href;
                  const Icon = link.icon;

                  return (
                    <Link
                      key={link.href}
                      href={`/${locale}${link.href}`}
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "group relative flex items-center gap-3 px-3 py-2.5 transition-all duration-200 text-[13px] font-semibold",
                        isActive
                          ? "bg-brand-50/80 text-brand-700 border-s-4 border-brand-600"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-800 border-s-4 border-transparent"
                      )}
                    >
                      <div className={cn(
                        "flex items-center justify-center w-8 h-8 rounded-lg transition-colors shrink-0",
                        isActive
                          ? "bg-white text-brand-600 shadow-sm shadow-brand-100 ring-1 ring-brand-100"
                          : "bg-slate-100/60 text-slate-400 group-hover:bg-slate-100 group-hover:text-slate-600"
                      )}>
                        <Icon size={16} strokeWidth={2} />
                      </div>
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            ));
          })()}
        </nav>

        {/* ── User Footer ── */}
        <form action={logoutAction} className="mt-auto border-t border-slate-200/80 bg-slate-50/50 p-3">
          <button title="Logout" className="w-full flex items-center gap-3 p-2.5 rounded-xl text-start outline-none hover:bg-white/80 focus:ring-2 focus:ring-brand-500/30 transition-all group">
            <div className="relative rounded-full p-[2px] bg-gradient-to-tr from-brand-500 via-cyan-400 to-brand-400 shadow-sm shrink-0">
              <Avatar className="h-9 w-9 border-2 border-white">
                <AvatarImage src={(user as any).profilePhotoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}&backgroundColor=0ea5e9&fontFamily=Inter&fontWeight=600`} />
                <AvatarFallback className="bg-gradient-to-br from-brand-50 to-white text-brand-700 font-bold text-sm">
                  {user.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold tracking-tight text-slate-800 truncate leading-tight">{user.name}</p>
              <p className="text-[10px] font-semibold text-slate-400 truncate mt-0.5">{t('Click to sign out')}</p>
            </div>
            <LogOut size={16} strokeWidth={2} className="text-slate-300 group-hover:text-red-400 shrink-0 transition-colors" />
          </button>
        </form>
      </aside>
    </>
  );
}
