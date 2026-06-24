/**
 * Data Retention Script
 * 
 * Enforces the 90-day retention policy:
 * - Deletes LocationPing records older than 90 days
 * - Anonymizes ExternalTechnician PII after job completion + 90 days
 * 
 * Run via: npx tsx scripts/data-retention.ts
 * Schedule via cron: 0 2 * * * (daily at 2 AM)
 */

import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);

  console.log(`[Data Retention] Running cleanup for records older than ${cutoff.toISOString()}`);

  // 1. Delete old LocationPing records
  const deletedPings = await prisma.locationPing.deleteMany({
    where: { recordedAt: { lt: cutoff } },
  });
  console.log(`[Data Retention] Deleted ${deletedPings.count} location pings`);

  // 2. Anonymize external technician PII for completed jobs > 90 days old
  const completedJobs = await prisma.job.findMany({
    where: {
      state: 'Completed',
      updatedAt: { lt: cutoff },
      isExternal: true,
      externalTechnician: { isNot: null },
    },
    select: { id: true },
  });

  let anonymized = 0;
  for (const job of completedJobs) {
    try {
      await prisma.externalTechnician.updateMany({
        where: { jobId: job.id, isVerified: true },
        data: {
          name: '[ANONYMIZED]',
          phone: '[ANONYMIZED]',
          alternateContact: null,
          address: null,
          idNumber: null,
          idPhotoUrl: null,
          selfieUrl: null,
          ocrRawJson: Prisma.DbNull,
        },
      });
      anonymized++;
    } catch (e) {
      // Individual failure shouldn't stop the batch
    }
  }
  console.log(`[Data Retention] Anonymized ${anonymized} external technician records`);

  // 3. Delete old audit logs (keep 1 year)
  const auditCutoff = new Date();
  auditCutoff.setFullYear(auditCutoff.getFullYear() - 1);
  const deletedAudits = await prisma.auditLog.deleteMany({
    where: { createdAt: { lt: auditCutoff } },
  });
  console.log(`[Data Retention] Deleted ${deletedAudits.count} audit logs (>1 year old)`);

  // 4. Delete expired, used onboard tokens
  const deletedTokens = await prisma.onboardToken.deleteMany({
    where: { used: true, expiresAt: { lt: cutoff } },
  });
  console.log(`[Data Retention] Deleted ${deletedTokens.count} expired onboard tokens`);

  // 5. Delete read notifications older than 30 days
  const notifCutoff = new Date();
  notifCutoff.setDate(notifCutoff.getDate() - 30);
  const deletedNotifs = await prisma.notification.deleteMany({
    where: { read: true, createdAt: { lt: notifCutoff } },
  });
  console.log(`[Data Retention] Deleted ${deletedNotifs.count} read notifications (>30 days)`);

  console.log('[Data Retention] Cleanup complete');
}

main()
  .catch((e) => {
    console.error('[Data Retention] Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
