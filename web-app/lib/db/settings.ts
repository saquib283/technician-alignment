import { prisma } from '@/lib/prisma';

export async function getSettings() {
  const rows = await prisma.systemSetting.findMany();
  return rows.reduce(
    (acc, row) => ({ ...acc, [row.key]: { value: row.value, label: row.label } }),
    {} as Record<string, { value: string; label: string | null }>
  );
}

export async function upsertSetting(key: string, value: string, label?: string) {
  return prisma.systemSetting.upsert({
    where: { key },
    update: { value, ...(label && { label }) },
    create: { key, value, label },
  });
}

export async function getSettingValue(key: string): Promise<string | null> {
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  return setting?.value ?? null;
}
