import { db } from "@/lib/db";

/**
 * Consomme une unité dans chaque compartiment si tous sont sous leur limite.
 * Verrou consultatif : deux requêtes simultanées ne peuvent pas dépasser le quota.
 */
export async function consume(limits: { bucket: string; max: number; windowMs: number }[]): Promise<string | null> {
  return db.$transaction(async (tx) => {
    for (const { bucket } of [...limits].sort((a, b) => a.bucket.localeCompare(b.bucket))) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${bucket}))`;
    }
    for (const { bucket, max, windowMs } of limits) {
      const used = await tx.usageEvent.count({ where: { bucket, createdAt: { gte: new Date(Date.now() - windowMs) } } });
      if (used >= max) return bucket;
    }
    await tx.usageEvent.createMany({ data: limits.map(({ bucket }) => ({ bucket })) });
    return null;
  });
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
