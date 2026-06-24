import { prisma } from '@/lib/prisma';

/**
 * Create an audit log entry for admin/system actions.
 * This covers user CRUD, outlet changes, permission modifications, settings updates, etc.
 */
export async function createAuditLog(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipAddress?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        before: params.before as any,
        after: params.after as any,
        ipAddress: params.ipAddress,
      },
    });
  } catch (error) {
    // Audit logging should never block the main operation
    console.error('Failed to create audit log:', error);
  }
}

/**
 * Helper to extract a safe snapshot of an object for audit before/after comparison.
 * Strips sensitive fields like passwordHash.
 */
export function sanitizeForAudit(obj: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!obj) return null;
  const { passwordHash, refreshToken, ...safe } = obj as Record<string, unknown>;
  return safe;
}
