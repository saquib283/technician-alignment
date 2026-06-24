import { NextResponse } from 'next/server';
import { getApiSession, apiResponse, apiError } from '@/lib/api-auth';
import { getJobTypes } from '@/lib/db/job-types';

export async function GET(request: Request) {
  const session = await getApiSession(request);
  if (!session?.user) {
    return apiError('Unauthorized', 'UNAUTHORIZED', 401);
  }

  try {
    const jobTypes = await getJobTypes();
    return apiResponse(jobTypes);
  } catch (error: any) {
    console.error('Failed to get job types', error);
    return apiError('Internal Server Error', 'INTERNAL_ERROR', 500);
  }
}

export async function POST(request: Request) {
  const session = await getApiSession(request);
  if (!session?.user || (session.user.role !== 'admin' && session.user.role !== 'sub_admin')) {
    return apiError('Unauthorized', 'UNAUTHORIZED', 401);
  }

  try {
    const data = await request.json();
    if (!data.name || !data.description) {
      return apiError('Invalid payload', 'BAD_REQUEST', 400);
    }

    const { createJobType } = await import('@/lib/db/job-types');
    const newJobType = await createJobType({
      name: data.name,
      description: data.description
    });

    return apiResponse(newJobType, 201);
  } catch (error: any) {
    console.error('Failed to create job type:', error);
    return apiError(error.message || 'Internal server error', 'INTERNAL_ERROR', 500);
  }
}
