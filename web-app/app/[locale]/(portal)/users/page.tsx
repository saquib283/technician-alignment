'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, Filter, ShieldCheck, Shield, Activity, Store, Wrench, ChevronRight, User as UserIcon, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { User, Role } from '@/types';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const getRoleConfig = (t: any): Record<string, { label: string, icon: any, color: string }> => ({
  admin: { label: t('systemAdmin'), icon: <ShieldCheck className="w-4 h-4" />, color: 'text-purple-600 bg-purple-50' },
  sub_admin: { label: t('subAdmin'), icon: <Shield className="w-4 h-4" />, color: 'text-blue-600 bg-blue-50' },
  operations: { label: t('operations'), icon: <Activity className="w-4 h-4" />, color: 'text-emerald-600 bg-emerald-50' },
  outlet: { label: t('outletUser'), icon: <Store className="w-4 h-4" />, color: 'text-orange-600 bg-orange-50' },
  internal_technician: { label: t('internalTechnician'), icon: <Wrench className="w-4 h-4" />, color: 'text-slate-600 bg-slate-100' },
  external_technician: { label: t('externalTechnician'), icon: <UserIcon className="w-4 h-4" />, color: 'text-amber-600 bg-amber-50' },
  vendor: { label: t('externalTechnician'), icon: <UserIcon className="w-4 h-4" />, color: 'text-amber-600 bg-amber-50' }
});

export default function UsersPage() {
  const t = useTranslations('Users');
  const ROLE_CONFIG = getRoleConfig(t);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');
  const [userType, setUserType] = useState<'internal' | 'external'>('internal');

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ['users', roleFilter],
    queryFn: () => api.get(`/users${roleFilter !== 'all' ? `?role=${roleFilter}` : ''}`),
  });

  const filteredUsers = users?.filter(u => {
    // Hide vendor role completely
    if (u.role === 'vendor') return false;

    const isExternal = u.role === 'external_technician';
    if (userType === 'internal' && isExternal) return false;
    if (userType === 'external' && !isExternal) return false;

    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  }) || [];

  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('teamDirectory')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('usersDescription')}
              </p>
            </div>
          </div>
          <Button asChild className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-sm transition-all h-10 px-5 rounded-lg font-medium text-sm cursor-pointer border border-transparent shrink-0 text-white">
            <Link href="/users/new">
              <Plus size={16} /> {t('registerUser')}
            </Link>
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <Tabs value={userType} onValueChange={(val) => { setUserType(val as 'internal' | 'external'); setRoleFilter('all'); }} className="w-full">
        <div className="bg-white shadow-sm rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 pt-4 border-b border-slate-100 bg-slate-50/50">
            <TabsList className="bg-slate-200/50 p-1 mb-3">
              <TabsTrigger value="internal" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">{t('internalTeamTab')}</TabsTrigger>
              <TabsTrigger value="external" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">{t('externalTechniciansTab')}</TabsTrigger>
            </TabsList>
          </div>

          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input
              placeholder={t('searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ps-11 h-11 bg-white border-slate-200 shadow-sm focus:border-brand-500 focus:ring-brand-500 rounded-xl transition-all"
            />
          </div>
          <div className="w-full sm:w-[220px]">
            <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as any)}>
              <SelectTrigger className="h-11 bg-white border-slate-200 shadow-sm rounded-xl font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-2 truncate">
                  <Filter size={16} className="text-brand-500 shrink-0" />
                  <span className="capitalize truncate">
                    {roleFilter === 'all' ? t('allRoles') : ROLE_CONFIG[roleFilter]?.label}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2"><UserIcon className="w-4 h-4 text-slate-400" /> {t('allRoles')}</div>
                </SelectItem>
                {Object.entries(ROLE_CONFIG).filter(([key]) => {
                  if (key === 'vendor') return false; // Hide vendor role completely
                  const isExternal = key === 'external_technician';
                  return userType === 'external' ? isExternal : !isExternal;
                }).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <div className={config.color.split(' ')[0]}>{config.icon}</div>
                      {config.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table Area */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b border-slate-100">
                <TableHead className="h-12 font-bold text-xs uppercase tracking-wider text-slate-500 ps-6">{t('profile')}</TableHead>
                <TableHead className="h-12 font-bold text-xs uppercase tracking-wider text-slate-500">{t('contact')}</TableHead>
                <TableHead className="h-12 font-bold text-xs uppercase tracking-wider text-slate-500">{t('systemRole')}</TableHead>
                <TableHead className="h-12 font-bold text-xs uppercase tracking-wider text-slate-500">{t('status')}</TableHead>
                <TableHead className="h-12 text-end pe-6"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                      <p className="font-medium">{t('loadingDirectory')}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Search className="w-12 h-12 mb-4 text-slate-300" />
                      <p className="font-medium text-lg text-slate-600 mb-1">{t('noUsersFound')}</p>
                      <p className="text-sm">{t('adjustSearch')}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  const roleCfg = ROLE_CONFIG[user.role] || ROLE_CONFIG.internal_technician;
                  return (
                    <TableRow
                      key={user.id}
                      className="group hover:bg-brand-50/30 transition-colors border-b border-slate-100 cursor-pointer"
                      onClick={() => window.location.href = `/users/${user.id}`}
                    >
                      <TableCell className="ps-6 py-4">
                        <div className="flex items-center gap-4">
                          {user.profilePhotoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={user.profilePhotoUrl}
                              alt={user.name}
                              className="h-10 w-10 rounded-full object-cover border border-slate-200 shadow-sm shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-brand-100 to-brand-50 flex items-center justify-center text-brand-700 font-bold border border-brand-200 shadow-sm shrink-0">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900 group-hover:text-brand-700 transition-colors">{user.name}</div>
                            {user.employeeId && <div className="text-xs text-slate-500 font-mono mt-0.5">{user.employeeId}</div>}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-slate-600">{user.email}</div>
                        {user.phone && <div className="text-xs text-slate-400 mt-0.5">{user.phone}</div>}
                      </TableCell>
                      <TableCell>
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${roleCfg.color} ring-1 ring-inset ring-current/10`}>
                          {roleCfg.icon}
                          {roleCfg.label}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={`inline-flex items-center gap-1.5 ${user.active ? 'text-emerald-700' : 'text-slate-500'}`}>
                          <div className={`w-2 h-2 rounded-full ${user.active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`}></div>
                          <span className="text-xs font-bold">{user.active ? t('active') : t('suspended')}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-end pe-6">
                        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-400 group-hover:border-brand-300 group-hover:text-brand-600 group-hover:bg-brand-50 transition-all shadow-sm">
                          <ChevronRight className="rtl:rotate-180" size={16} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      </Tabs>
    </div>
  );
}
