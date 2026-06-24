import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { Role } from '@prisma/client';
import { z } from 'zod';

export type ApiSession = {
  user: {
    id?: string;
    role: Role;
    outletId?: string;
    scopedOutletIds?: string[];
    vendorId?: string;
  };
  isApiKey: boolean;
};

/**
 * Validates the incoming request for either a NextAuth session or a Bearer API Key.
 */
export async function getApiSession(request: Request): Promise<ApiSession | null> {
  // 1. Check for NextAuth Web Session
  const session = await auth();
  if (session?.user) {
    return {
      user: {
        id: session.user.id,
        role: session.user.role as Role,
        outletId: session.user.outletId || undefined,
        scopedOutletIds: session.user.scopedOutletIds || undefined,
        vendorId: (session.user as any).vendorId || undefined,
      },
      isApiKey: false,
    };
  }

  // 2. Check for Authorization Header (API Key)
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split(' ')[1];
  if (!token) return null;

  const apiKey = await prisma.apiKey.findUnique({
    where: { key: token, active: true },
  });

  if (!apiKey) {
    return null;
  }

  return {
    user: {
      id: apiKey.userId || undefined,
      role: apiKey.role,
      outletId: apiKey.outletId || undefined,
    },
    isApiKey: true,
  };
}

/**
 * Standardized success response for the API
 */
export function apiResponse(data: any, status: number = 200, meta?: any) {
  return NextResponse.json(
    { success: true, data, ...(meta ? { meta } : {}) },
    { status }
  );
}

/**
 * Standardized error response for the API
 */
export function apiError(message: string, code: string = 'ERROR', status: number = 400, details?: any) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {})
      },
    },
    { status }
  );
}

// --- Robustness Additions ---

/**
 * Basic in-memory rate limiter
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(identifier: string, limit: number = 100, windowMs: number = 60000): boolean {
  const now = Date.now();
  let record = rateLimitMap.get(identifier);

  if (!record || record.resetAt < now) {
    record = { count: 1, resetAt: now + windowMs };
    rateLimitMap.set(identifier, record);
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

export type ApiContext = any;

export type ApiHandlerContext<QuerySchema extends z.ZodTypeAny = any, BodySchema extends z.ZodTypeAny = any> = {
  request: Request;
  session: ApiSession;
  context: ApiContext;
  query: z.infer<QuerySchema>;
  body: z.infer<BodySchema>;
  params: any;
};

type HandlerOptions<QuerySchema extends z.ZodTypeAny, BodySchema extends z.ZodTypeAny> = {
  requireAuth?: boolean;
  allowedRoles?: Role[];
  querySchema?: QuerySchema;
  bodySchema?: BodySchema;
  rateLimit?: { limit: number; windowMs: number };
};

/**
 * Higher-order function to wrap API handlers for robust error catching, validation, and auth
 */
export function withApiHandler<QuerySchema extends z.ZodTypeAny = z.ZodTypeAny, BodySchema extends z.ZodTypeAny = z.ZodTypeAny>(
  handler: (ctx: ApiHandlerContext<QuerySchema, BodySchema>) => Promise<NextResponse>,
  options: HandlerOptions<QuerySchema, BodySchema> = {}
) {
  return async (request: Request, context: any) => {
    try {
      // 1. Rate Limiting
      const ip = request.headers.get('x-forwarded-for') || 'unknown-ip';
      const rLimit = options.rateLimit?.limit || 100;
      const rWindowMs = options.rateLimit?.windowMs || 60000;
      
      if (!checkRateLimit(ip, rLimit, rWindowMs)) {
        return apiError('Too many requests, please try again later.', 'RATE_LIMITED', 429);
      }

      // 2. Authentication
      const requireAuth = options.requireAuth ?? true;
      let session: ApiSession | null = null;
      
      if (requireAuth) {
        session = await getApiSession(request);
        if (!session?.user) {
          return apiError('Unauthorized', 'UNAUTHORIZED', 401);
        }

        // Apply another layer of rate limiting for authenticated users based on ID
        if (session.user.id) {
          if (!checkRateLimit(`user:${session.user.id}`, rLimit, rWindowMs)) {
            return apiError('Too many requests, please try again later.', 'RATE_LIMITED', 429);
          }
        }

        // 3. Role Authorization
        if (options.allowedRoles && options.allowedRoles.length > 0) {
          if (!options.allowedRoles.includes(session.user.role)) {
            return apiError('Forbidden. Insufficient permissions.', 'FORBIDDEN', 403);
          }
        }
      }

      // 4. Query Validation
      let query: any = {};
      if (options.querySchema) {
        const url = new URL(request.url);
        const searchParams = Object.fromEntries(url.searchParams.entries());
        const parseResult = options.querySchema.safeParse(searchParams);
        
        if (!parseResult.success) {
          return apiError('Invalid query parameters', 'VALIDATION_ERROR', 400, parseResult.error.format());
        }
        query = parseResult.data;
      }

      // 5. Body Validation
      let body: any = {};
      if (options.bodySchema && ['POST', 'PUT', 'PATCH'].includes(request.method)) {
        try {
          const rawBody = await request.json();
          const parseResult = options.bodySchema.safeParse(rawBody);
          if (!parseResult.success) {
            return apiError('Invalid request body', 'VALIDATION_ERROR', 400, parseResult.error.format());
          }
          body = parseResult.data;
        } catch (e) {
          return apiError('Invalid JSON format', 'BAD_REQUEST', 400);
        }
      }

      // 6. Execute Handler
      return await handler({
        request,
        session: session!,
        context,
        query,
        body,
        params: context?.params ? await context.params : {}
      });

    } catch (error: unknown) {
      console.error('[API Error]', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      return apiError('Internal Server Error', 'INTERNAL_ERROR', 500, process.env.NODE_ENV === 'development' ? message : undefined);
    }
  };
}
