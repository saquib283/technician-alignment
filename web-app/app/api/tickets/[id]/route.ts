import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { fetchTicketById, TicketingApiError } from '@/lib/ticketing-client';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/tickets/{id}
 * 
 * Proxies to the external ticketing system and returns ticket details.
 * Also checks if a job already exists for this ticket.
 * Protected: admin, sub_admin, operations only.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allowedRoles = ['admin', 'sub_admin', 'operations'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const ticketId = parseInt(id, 10);

    if (isNaN(ticketId) || ticketId <= 0) {
      return NextResponse.json(
        { error: 'Invalid ticket ID. Must be a positive integer.' },
        { status: 400 }
      );
    }

    // Fetch ticket from external system
    const ticket = await fetchTicketById(ticketId);

    // Map numeric status to string labels
    const STATUS_MAP: Record<number, string> = {
      1: 'open',
      2: 'pending',
      3: 'resolved',
      4: 'closed',
    };

    // Find all existing jobs for this ticket
    const existingJobs = await prisma.job.findMany({
      where: { externalTicketId: ticketId },
      select: { id: true, state: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const TICKETING_BASE = 'https://tickets.mysteryrooms.work';

    return NextResponse.json({
      ticket: {
        id: ticket.id,
        ticket_no: ticket.ticket_no,
        title: ticket.title,
        content: ticket.ticket_content,
        priority: ticket.priority,
        status: STATUS_MAP[ticket.status] || 'open',
        created_at: ticket.created_at,
        updated_at: ticket.updated_at,
        customer: ticket.get_customer
          ? { id: ticket.get_customer.id, name: ticket.get_customer.full_name, email: ticket.get_customer.email }
          : null,
        product_category: ticket.get_product_category
          ? { id: ticket.get_product_category.id, name: ticket.get_product_category.title }
          : null,
        replies: (ticket.get_reply_comments || []).map((r) => ({
          id: r.id,
          content: r.ticket_comment,
          content_type: r.content_type || 'html',
          created_at: r.created_at,
          user: r.get_created_by ? { name: r.get_created_by.full_name } : null,
          attachments: (r.comment_files || []).map((f) => ({
            id: f.id,
            file_name: f.file_title,
            file_url: `${TICKETING_BASE}/${f.file_path}`,
          })),
        })),
        attachments: (ticket.ticket_files || []).map((f) => ({
          id: f.id,
          file_name: f.file_title,
          file_url: `${TICKETING_BASE}/${f.file_path}`,
        })),
      },
      existingJobs: existingJobs.map(job => ({
        id: job.id,
        state: job.state,
        createdAt: job.createdAt
      })),
    });
  } catch (error) {
    if (error instanceof TicketingApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status === 404 ? 404 : 502 }
      );
    }

    console.error('[API /tickets/:id] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
