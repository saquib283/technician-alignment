'use server';

import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

function generatePassword(): string {
  // Generate a simple 8-char password: 4 letters + 4 digits
  const letters = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  let pw = '';
  for (let i = 0; i < 4; i++) pw += letters[Math.floor(Math.random() * letters.length)];
  for (let i = 0; i < 4; i++) pw += digits[Math.floor(Math.random() * digits.length)];
  return pw;
}

export async function checkExistingExternalTech(phone: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { phone, role: 'external_technician' },
      select: { id: true, name: true, phone: true, email: true },
    });
    if (user) {
      return { exists: true, user };
    }
    return { exists: false };
  } catch (error) {
    return { exists: false, error: 'Failed to check' };
  }
}

export async function registerExternalTechnician(
  outletId: string,
  data: {
    name: string;
    phone: string;
    companyName?: string;
    workSpecialization?: string;
    idNumber?: string;
    selfieUrl?: string;
    idPhotoUrl?: string;
  }
) {
  try {
    // Check if already registered
    const existing = await prisma.user.findFirst({
      where: { phone: data.phone, role: 'external_technician' },
    });

    if (existing) {
      return {
        success: true,
        isReturning: true,
        user: { id: existing.id, name: existing.name, phone: existing.phone, email: existing.email },
      };
    }

    // Generate credentials
    const plainPassword = generatePassword();
    const passwordHash = await bcrypt.hash(plainPassword, 10);
    const email = `ext_${data.phone}@technician.local`;

    // Create User record
    const user = await prisma.user.create({
      data: {
        name: data.name,
        phone: data.phone,
        email,
        passwordHash,
        role: 'external_technician',
        profilePhotoUrl: data.selfieUrl || undefined,
        idProofUrl: data.idPhotoUrl || undefined,
      },
    });

    return {
      success: true,
      isReturning: false,
      user: { id: user.id, name: user.name, phone: user.phone, email: user.email },
      credentials: { email, password: plainPassword },
    };
  } catch (error) {
    console.error('External registration error:', error);
    return { success: false, error: 'Failed to register technician' };
  }
}

export async function getOutletForRegistration(outletId: string) {
  try {
    const outlet = await prisma.outlet.findUnique({
      where: { id: outletId, active: true },
      select: { id: true, name: true, address: true, city: true },
    });
    if (!outlet) return { success: false, error: 'Outlet not found' };
    return { success: true, outlet };
  } catch (error) {
    return { success: false, error: 'Failed to load outlet' };
  }
}
