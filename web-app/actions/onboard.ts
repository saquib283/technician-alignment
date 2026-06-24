'use server';

import { submitOnboarding, validateOnboardToken } from '@/lib/db/onboard';

export async function validateOnboardTokenAction(token: string) {
  try {
    const result = await validateOnboardToken(token);
    if (!result.valid) {
      return { success: false, error: result.error };
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to validate token' };
  }
}

export async function submitOnboardingAction(
  token: string,
  data: {
    name: string;
    phone: string;
    alternateContact?: string;
    address?: string;
    companyName?: string;
    workSpecialization?: string;
    idType?: string;
    idNumber?: string;
    selfieUrl?: string;
    idPhotoUrl?: string;
  }
) {
  try {
    const result = await submitOnboarding(token, data);
    return { 
      success: true, 
      jobId: result.jobId,
      credentials: result.generatedPassword ? {
        email: `ext_${data.phone}@technician.local`,
        password: result.generatedPassword
      } : undefined
    };
  } catch (error) {
    return { success: false, error: 'Failed to submit onboarding' };
  }
}

export async function submitManualOnboardingAction(
  jobId: string,
  managerId: string,
  data: {
    name: string;
    phone: string;
    alternateContact?: string;
    address?: string;
    companyName?: string;
    workSpecialization?: string;
    idType?: string;
    idNumber?: string;
    selfieUrl?: string;
    idPhotoUrl?: string;
  }
) {
  try {
    const { submitManualOnboarding } = await import('@/lib/db/onboard');
    const result = await submitManualOnboarding(jobId, managerId, data);
    return { success: true, jobId: result.jobId };
  } catch (error) {
    return { success: false, error: 'Failed to submit manual onboarding' };
  }
}

export async function getJobOnboardTokenAction(jobId: string) {
  try {
    const { prisma } = await import('@/lib/prisma');
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { 
        onboardToken: true,
        jobType: true,
        outlet: true
      },
    });
    
    if (!job || !job.onboardToken) {
      return { success: false, error: 'Token not found' };
    }
    
    return { 
      success: true, 
      token: job.onboardToken.token,
      jobDetails: {
        type: job.jobType.name,
        outlet: job.outlet.name
      }
    };
  } catch (error) {
    return { success: false, error: 'Failed to get token' };
  }
}
