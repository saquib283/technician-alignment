import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getOutletById } from '@/lib/db/outlets';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Scoped outlet check for sub_admin could be added here
  const outlet = await getOutletById(id);
  
  if (!outlet) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  return NextResponse.json(outlet);
}
