import { and, eq, lt } from "drizzle-orm";
import { db } from "./index.js";
import { organizations, telemetryEvents } from "./schema.js";

const RETENTION_INTERVAL_MS = 6 * 60 * 60 * 1000;

export async function purgeExpiredTelemetry(): Promise<number> {
  const organizationsWithRetention = await db
    .select({ id: organizations.id, retentionDays: organizations.retentionDays })
    .from(organizations);

  let deletedCount = 0;
  for (const organization of organizationsWithRetention) {
    const cutoff = new Date(Date.now() - organization.retentionDays * 24 * 60 * 60 * 1000);
    const deleted = await db
      .delete(telemetryEvents)
      .where(
        and(
          eq(telemetryEvents.organizationId, organization.id),
          lt(telemetryEvents.occurredAt, cutoff),
        ),
      )
      .returning({ id: telemetryEvents.id });
    deletedCount += deleted.length;
  }
  return deletedCount;
}

export function startRetentionCleanup(): () => void {
  const run = () => {
    void purgeExpiredTelemetry()
      .then((count) => {
        if (count > 0) console.info(`Removed ${count} expired telemetry events`);
      })
      .catch((error: unknown) => {
        console.error("Telemetry retention cleanup failed", error);
      });
  };
  const timer = setInterval(run, RETENTION_INTERVAL_MS);
  timer.unref();
  run();
  return () => clearInterval(timer);
}
