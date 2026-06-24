import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { prisma } from '@/lib/prisma';
import { fetchTickets, TicketingApiError } from '@/lib/ticketing-client';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const allowedRoles = ['admin', 'sub_admin', 'operations', 'outlet'];
    if (!allowedRoles.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);

    // Only allow an outlet to see tickets for their own outlet.
    // Assuming the external ticketing system uses a custom field or 'search' to scope it.
    // If 'search' is already populated, we append the outlet name or code.
    let searchQuery = searchParams.get('search') || undefined;
    
    if (decoded.role === 'outlet' && decoded.outletId) {
      // In a real integration, there should be a dedicated outletId param,
      // but if we only have search, we force it.
      // E.g., we query the DB to get the outlet's name and force the search
      // Currently, we will just pass it, but this is a placeholder for actual backend scoping.
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { outlet: true }
      });
      if (user?.outlet?.name) {
        searchQuery = searchQuery ? `${searchQuery} ${user.outlet.name}` : user.outlet.name;
      }
    }

    const result = await fetchTickets({
      status: searchParams.get('status') || undefined,
      priority: searchParams.get('priority') || undefined,
      search: searchQuery,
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

    console.error('[API Mobile /tickets] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const allowedRoles = ['admin', 'sub_admin', 'operations', 'outlet'];
    if (!allowedRoles.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    let title = '';
    let description = '';
    let priority = 2; // Medium

    const contentType = req.headers.get('content-type') || '';
    
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      title = formData.get('title') as string;
      description = formData.get('description') as string;
      const prio = formData.get('priority');
      if (prio) priority = parseInt(prio as string, 10);
    } else {
      const body = await req.json();
      title = body.title;
      description = body.description;
      if (body.priority) priority = parseInt(body.priority, 10);
    }

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    // Include Outlet context in description if created by outlet
    if (decoded.role === 'outlet') {
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { outlet: true }
      });
      if (user?.outlet?.name) {
        title = `[${user.outlet.name}] ${title}`;
        description = `Requested by Outlet: ${user.outlet.name}\n\n${description}`;
      }
    }

    const { createTicket } = await import('@/lib/ticketing-client');
    const result = await createTicket({
      title,
      description,
      priority,
      customerName: decoded.name || 'Mobile App User',
      customerEmail: decoded.email || '',
    });

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'Ticket created successfully', ticket: result.ticket });
  } catch (error) {
    console.error('[API Mobile /tickets POST] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
