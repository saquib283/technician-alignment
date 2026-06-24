// Server-side only — ticketing system API client

// ─── Types ──────────────────────────────────────────────────

export interface TicketCustomer {
  id: number;
  full_name: string;
  email: string;
}

export interface TicketProductCategory {
  id: number;
  title: string;
}

export interface TicketReplyFile {
  id: number;
  ticket_id: number;
  comment_id: number;
  file_title: string;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export interface TicketReply {
  id: number;
  ticket_id: number;
  ticket_comment: string;
  content_type?: string;
  created_at: string;
  updated_at: string;
  get_created_by?: { id: number; full_name: string; email: string };
  comment_files?: TicketReplyFile[];
}

export interface TicketFile {
  id: number;
  ticket_id: number;
  file_title: string;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export interface TicketResponse {
  id: number;
  ticket_no: string;
  title: string;
  ticket_content: string;
  priority: number;           // 1=Low, 2=Medium, 3=High, 4=Urgent
  status: number;             // numeric status from external system
  created_at: string;
  updated_at: string;
  get_customer: TicketCustomer | null;
  get_product_category: TicketProductCategory | null;
  get_reply_comments: TicketReply[];
  ticket_files: TicketFile[];
}

export interface TicketListItem {
  id: number;
  ticket_no: string;
  title: string;
  priority: number;
  status: number;
  created_at: string;
  updated_at: string;
  customer_name: string | null;
  product_category: string | null;
}

export interface TechnicianUpdate {
  title?: string;
  content?: string;
  technician_name?: string;
  technician_id?: string;
  source_app?: string;
  metadata?: Record<string, any>;
  files?: File[];
}

// ─── Configuration ──────────────────────────────────────────

const TICKETING_BASE_URL = 'https://tickets.mysteryrooms.work/api/v1';

function getApiToken(): string {
  const token = process.env.TICKETING_API_TOKEN;
  if (!token) {
    throw new Error('TICKETING_API_TOKEN environment variable is not set');
  }
  return token.trim();
}

// ─── Priority Mapping ───────────────────────────────────────

const PRIORITY_MAP: Record<number, string> = {
  1: 'High',
  2: 'Medium',
  3: 'Low',
};

export function mapTicketPriority(ticketPriority: number): string {
  return PRIORITY_MAP[ticketPriority] || 'Medium';
}

// ─── API Client ─────────────────────────────────────────────

/**
 * Fetch a paginated list of tickets from the external ticketing system.
 */
export async function fetchTickets(params?: {
  status?: string;
  priority?: string;
  search?: string;
  per_page?: number;
  page?: number;
}): Promise<{ tickets: TicketListItem[]; meta: { total: number; per_page: number; current_page: number; last_page: number } }> {
  const token = getApiToken();

  const url = new URL(`${TICKETING_BASE_URL}/tickets`);
  if (params?.status) {
    const statusMap: Record<string, string> = {
      open: '1',
      closed: '2',
      reopen: '3',
      flagged: '4',
    };
    url.searchParams.set('status', statusMap[params.status] || params.status);
  }
  if (params?.priority) {
    const priorityMap: Record<string, string> = {
      High: '1',
      Medium: '2',
      Low: '3',
    };
    url.searchParams.set('priority', priorityMap[params.priority] || params.priority);
  }
  if (params?.search) url.searchParams.set('search', params.search);
  if (params?.per_page) url.searchParams.set('per_page', params.per_page.toString());
  if (params?.page) url.searchParams.set('page', params.page.toString());

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown error');
    throw new TicketingApiError(res.status, `Ticketing API error: ${errorText}`);
  }

  const json = await res.json();

  // The API returns paginated data
  const rawTickets = json.data?.data || json.data || [];
  const tickets: TicketListItem[] = rawTickets.map((t: any) => ({
    id: t.id,
    ticket_no: t.ticket_no,
    title: t.title,
    priority: t.priority,
    status: t.status,
    created_at: t.created_at,
    updated_at: t.updated_at,
    customer_name: t.get_customer?.full_name || t.customer?.full_name || null,
    product_category: t.get_product_category?.title || t.product_category?.title || null,
  }));

  // If searching by a numeric ID, the ticketing API's "search" parameter usually fails.
  // We can manually fetch the ticket by ID and inject it into the results.
  if (params?.search && /^\d+$/.test(params.search)) {
    try {
      const ticketById = await fetchTicketById(parseInt(params.search, 10));
      // If the user explicitly searched for an ID, ALWAYS return it, bypassing status/priority filters.
      if (!tickets.some(t => t.id === ticketById.id)) {
        tickets.unshift({
          id: ticketById.id,
          ticket_no: ticketById.ticket_no,
          title: ticketById.title,
          priority: ticketById.priority,
          status: ticketById.status,
          created_at: ticketById.created_at,
          updated_at: ticketById.updated_at,
          customer_name: ticketById.get_customer?.full_name || null,
          product_category: ticketById.get_product_category?.title || null,
        });
      }
    } catch (e) {
      // Ignore errors (e.g., ticket not found)
    }
  }

  return {
    tickets,
    meta: {
      total: json.data?.total || tickets.length,
      per_page: json.data?.per_page || params?.per_page || 15,
      current_page: json.data?.current_page || 1,
      last_page: json.data?.last_page || 1,
    },
  };
}

/**
 * Create a new ticket in the external ticketing system.
 */
export async function createTicket(data: {
  title: string;
  description: string;
  priority?: number;
  customerName?: string;
  customerEmail?: string;
  files?: File[];
}): Promise<{ success: boolean; ticket?: any; message?: string }> {
  const token = getApiToken();

  const formData = new FormData();
  formData.append('title', data.title);
  formData.append('ticket_content', data.description);
  
  if (data.priority) formData.append('priority', data.priority.toString());
  if (data.customerName) formData.append('customer_name', data.customerName);
  if (data.customerEmail) formData.append('customer_email', data.customerEmail);

  if (data.files) {
    for (const file of data.files) {
      formData.append('files[]', file);
    }
  }

  const res = await fetch(`${TICKETING_BASE_URL}/tickets`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
    },
    body: formData,
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown error');
    return { success: false, message: errorText };
  }

  const json = await res.json().catch(() => ({}));
  return { success: true, ticket: json.data || json };
}

/**
 * Fetch a ticket by its database ID from the external ticketing system.
 */
export async function fetchTicketById(ticketId: number): Promise<TicketResponse> {
  const token = getApiToken();

  const res = await fetch(`${TICKETING_BASE_URL}/tickets/${ticketId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
    },
    // No caching — always get fresh data
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 404) {
      throw new TicketingApiError(404, `Ticket with ID ${ticketId} not found`);
    }
    const errorText = await res.text().catch(() => 'Unknown error');
    throw new TicketingApiError(res.status, `Ticketing API error: ${errorText}`);
  }

  const json = await res.json();

  // The API returns { status, data: { ticket: {...}, custom_fields: [...] } }
  const ticket = json.data?.ticket || json.data || json;
  return ticket as TicketResponse;
}

/**
 * Submit a technician update to the external ticketing system.
 * This is called automatically when technicians update job status, complete checklist items, etc.
 */
export async function submitTechnicianUpdate(
  ticketId: number,
  update: TechnicianUpdate
): Promise<{ success: boolean; message?: string }> {
  const token = getApiToken();

  // Build multipart form data
  const formData = new FormData();

  if (update.title) formData.append('title', update.title);
  if (update.content) formData.append('content', update.content);
  if (update.technician_name) formData.append('technician_name', update.technician_name);
  if (update.technician_id) formData.append('technician_id', update.technician_id);
  if (update.source_app) formData.append('source_app', update.source_app);
  if (update.metadata) formData.append('metadata', JSON.stringify(update.metadata));

  if (update.files) {
    for (const file of update.files) {
      formData.append('files[]', file);
    }
  }

  const res = await fetch(`${TICKETING_BASE_URL}/tickets/${ticketId}/technician-update`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      // Do NOT set Content-Type — fetch will set multipart/form-data with boundary automatically
    },
    body: formData,
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown error');
    console.error(`[TicketSync] Failed to submit technician update for ticket ${ticketId}:`, errorText);
    return { success: false, message: errorText };
  }

  const json = await res.json().catch(() => ({}));
  return { success: true, message: json.message };
}

// ─── Error Class ────────────────────────────────────────────

export class TicketingApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'TicketingApiError';
    this.status = status;
  }
}
