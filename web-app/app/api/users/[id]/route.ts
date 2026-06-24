import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserById } from '@/lib/db/users';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await getUserById(id);
  
  if (!user) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  // Flatten relation mappings for the form
  const formattedUser = {
    ...user,
    skills: user.skills.map(s => s.jobTypeId),
    scopedOutletIds: user.scopedOutlets.map(s => s.outletId)
  };

  return NextResponse.json(formattedUser);
}
