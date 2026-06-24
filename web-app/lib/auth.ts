import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { z } from 'zod';
import { getUserByEmail } from '@/lib/db/users';
import { prisma } from '@/lib/prisma';
import type { Role } from '@/types';
import { authConfig } from './auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      id: 'vendor-token',
      name: 'Vendor Token',
      credentials: {
        token: { label: 'Token', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.token || typeof credentials.token !== 'string') return null;

        const vendor = await prisma.vendor.findUnique({
          where: { portalToken: credentials.token, active: true },
        });

        if (!vendor) return null;

        return {
          id: `vendor-${vendor.id}`,
          name: vendor.name,
          email: `${vendor.id}@vendor.internal`,
          role: 'vendor' as Role,
          vendorId: vendor.id,
        };
      },
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await getUserByEmail(email);
        if (!user || !user.active) return null;

        const isValid = await compare(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as Role,
          outletId: user.outletId ?? undefined,
          scopedOutletIds: user.scopedOutlets.map((s) => s.outletId),
          profilePhotoUrl: user.profilePhotoUrl ?? undefined,
          vendorId: user.vendorId ?? undefined,
        };
      },
    }),
    CredentialsProvider({
      id: 'otp',
      name: 'OTP',
      credentials: {
        email: { label: 'Email', type: 'email' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        const parsed = z
          .object({ email: z.string().email(), otp: z.string().min(4) })
          .safeParse(credentials);

        if (!parsed.success) return null;

        const { email, otp } = parsed.data;

        const user = await getUserByEmail(email);
        if (!user || !user.active) return null;

        // In a real app, verify OTP from DB/Redis here. 
        // For MVP, accept '123456' as valid OTP for external workers.
        if (otp !== '123456') return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as Role,
          outletId: user.outletId ?? undefined,
          scopedOutletIds: user.scopedOutlets.map((s) => s.outletId),
          profilePhotoUrl: user.profilePhotoUrl ?? undefined,
          vendorId: user.vendorId ?? undefined,
        };
      },
    }),
  ],
});
