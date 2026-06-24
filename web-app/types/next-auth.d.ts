import NextAuth, { type DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: 'admin' | 'hr' | 'sub_admin' | 'operations' | 'outlet' | 'internal_technician' | 'external_technician' | 'vendor';
      outletId?: string;
      accessToken?: string;
      scopedOutletIds?: string[];
      vendorId?: string;
    } & DefaultSession['user'];
  }

  interface User {
    role: 'admin' | 'hr' | 'sub_admin' | 'operations' | 'outlet' | 'internal_technician' | 'external_technician' | 'vendor';
    outletId?: string;
    accessToken?: string;
    scopedOutletIds?: string[];
    vendorId?: string;
  }
}
