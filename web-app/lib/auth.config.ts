import type { NextAuthConfig } from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import type { Role } from '@/types';

// Extend the JWT type to include our custom fields
declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    role?: Role;
    outletId?: string;
    scopedOutletIds?: string[];
    profilePhotoUrl?: string;
    vendorId?: string;
  }
}

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: Role }).role;
        token.outletId = (user as { outletId?: string }).outletId;
        token.scopedOutletIds = (user as { scopedOutletIds?: string[] }).scopedOutletIds;
        token.profilePhotoUrl = (user as { profilePhotoUrl?: string }).profilePhotoUrl;
        token.vendorId = (user as { vendorId?: string }).vendorId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.outletId = token.outletId;
        session.user.scopedOutletIds = token.scopedOutletIds;
        (session.user as any).profilePhotoUrl = token.profilePhotoUrl;
        (session.user as any).vendorId = token.vendorId;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
