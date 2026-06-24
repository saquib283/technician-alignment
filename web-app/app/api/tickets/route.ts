import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { fetchTickets, TicketingApiError } from '@/lib/ticketing-client';

/**
 * GET /api/tickets
 * 
 * List tickets from the external ticketing system with optional filters.
 * Supports: status, priority, search, per_page, page
 */
export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allowedRoles = ['admin', 'sub_admin', 'operations'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);

    const result = await fetchTickets({
      status: searchParams.get('status') || undefined,
      priority: searchParams.get('priority') || undefined,
      search: searchParams.get('search') || undefined,
      per_page: searchParams.has('per_page') ? parseInt(searchParams.get('per_page')!, 10) : 15,
      page: searchParams.has('page') ? parseInt(searchParams.get('page')!, 10) : 1,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof TicketingApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status >= 500 ? 502 : error.status }
      );
    }

    console.error('[API /tickets] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
