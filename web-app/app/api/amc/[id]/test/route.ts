import { NextResponse } from 'next/server';
import { getAMCById } from '@/lib/db/amc';

export async function GET(request: Request, context: any) {
  const { pathname } = new URL(request.url);
  const segments = pathname.split('/');
  const id = segments[segments.length - 2];
  
  try {
    const amc = await getAMCById(id);
    return NextResponse.json({ id, amc, params: await context.params });
  } catch (error: any) {
    return NextResponse.json({ id, error: error.message, stack: error.stack });
  }
}
