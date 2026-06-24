import { NextResponse } from 'next/server';
import { getApiSession, apiResponse, apiError } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const session = await getApiSession(request);
  if (session?.user?.role !== 'admin') {
    return apiError('Unauthorized', 'UNAUTHORIZED', 401);
  }

  try {
    const settingsList = await prisma.systemSetting.findMany();
    
    // Convert array to object
    const settingsObj: Record<string, string> = {};
    for (const s of settingsList) {
      settingsObj[s.key] = s.value;
    }

    return apiResponse(settingsObj);
  } catch (error: any) {
    console.error('Failed to fetch settings', error);
    return apiError('Internal Server Error', 'INTERNAL_ERROR', 500);
  }
}
