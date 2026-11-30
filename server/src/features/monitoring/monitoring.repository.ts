import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  sql,
} from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  apiKeys,
  incidents,
  memberships,
  notifications,
  projects,
  telemetryEvents,
  users,
} from "../../db/schema.js";
import type { IncidentQuery, LogQuery } from "./monitoring.validation.js";

function incidentConditions(organizationId: string, filters: IncidentQuery) {
  return and(
    eq(incidents.organizationId, organizationId),
    filters.status ? eq(incidents.status, filters.status) : undefined,
    filters.severity ? eq(incidents.severity, filters.severity) : undefined,
    filters.projectId ? eq(incidents.projectId, filters.projectId) : undefined,
    filters.search
      ? ilike(incidents.title, `%${filters.search.replace(/[%_]/g, "\\$&")}%`)
      : undefined,
  );
}

function logConditions(organizationId: string, filters: LogQuery) {
  return and(
    eq(telemetryEvents.organizationId, organizationId),
    filters.level ? eq(telemetryEvents.level, filters.level) : undefined,
    filters.environment ? eq(telemetryEvents.environment, filters.environment) : undefined,
    filters.projectId ? eq(telemetryEvents.projectId, filters.projectId) : undefined,
    filters.search
      ? ilike(telemetryEvents.message, `%${filters.search.replace(/[%_]/g, "\\$&")}%`)
      : undefined,
  );
}

export const monitoringRepository = {
  async dashboard(organizationId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [active, critical, eventsToday, resolved, latest, hourly, projectBreakdown, projectsCount] =
      await Promise.all([
        db
          .select({ value: count() })
          .from(incidents)
          .where(
            and(
              eq(incidents.organizationId, organizationId),
              inArray(incidents.status, ["open", "acknowledged"]),
            ),
          ),
        db
          .select({ value: count() })
          .from(incidents)
          .where(
            and(
              eq(incidents.organizationId, organizationId),
              eq(incidents.severity, "critical"),
              inArray(incidents.status, ["open", "acknowledged"]),
            ),
          ),
        db
          .select({ value: count() })
          .from(telemetryEvents)
          .where(
            and(
              eq(telemetryEvents.organizationId, organizationId),
              gte(telemetryEvents.occurredAt, since),
            ),
          ),
        db
          .select({ value: count() })
          .from(incidents)
          .where(
            and(
              eq(incidents.organizationId, organizationId),
              eq(incidents.status, "resolved"),
              gte(incidents.resolvedAt, since),
            ),
          ),
        db
          .select({
            id: incidents.id,
            title: incidents.title,
            severity: incidents.severity,
            status: incidents.status,
            eventCount: incidents.eventCount,
            lastSeenAt: incidents.lastSeenAt,
            projectName: projects.name,
          })
          .from(incidents)
          .innerJoin(projects, eq(incidents.projectId, projects.id))
          .where(
            and(
              eq(incidents.organizationId, organizationId),
              inArray(incidents.status, ["open", "acknowledged"]),
            ),
          )
          .orderBy(desc(incidents.lastSeenAt))
          .limit(6),
        db
          .select({
            hour: sql<string>`to_char(date_trunc('hour', ${telemetryEvents.occurredAt}), 'HH24:00')`,
            value: count(),
          })
          .from(telemetryEvents)
          .where(
            and(
              eq(telemetryEvents.organizationId, organizationId),
              gte(telemetryEvents.occurredAt, since),
            ),
          )
          .groupBy(sql`date_trunc('hour', ${telemetryEvents.occurredAt})`)
          .orderBy(sql`date_trunc('hour', ${telemetryEvents.occurredAt})`),
        db
          .select({
            projectId: projects.id,
            projectName: projects.name,
            eventCount: count(telemetryEvents.id),
          })
          .from(projects)
          .leftJoin(
            telemetryEvents,
            and(
              eq(telemetryEvents.projectId, projects.id),
              gte(telemetryEvents.occurredAt, since),
            ),
          )
          .where(eq(projects.organizationId, organizationId))
          .groupBy(projects.id)
          .orderBy(desc(count(telemetryEvents.id)))
          .limit(5),
        db
          .select({ value: count() })
          .from(projects)
          .where(eq(projects.organizationId, organizationId)),
      ]);

    return {
      activeIncidents: active[0]?.value ?? 0,
      criticalIncidents: critical[0]?.value ?? 0,
      eventsLast24Hours: eventsToday[0]?.value ?? 0,
      resolvedLast24Hours: resolved[0]?.value ?? 0,
      projectCount: projectsCount[0]?.value ?? 0,
      latestIncidents: latest,
      hourlyEvents: hourly,
      projectBreakdown,
    };
  },

  async listIncidents(organizationId: string, filters: IncidentQuery) {
    const where = incidentConditions(organizationId, filters);
    const [rows, total] = await Promise.all([
      db
        .select({
          id: incidents.id,
          title: incidents.title,
          message: incidents.message,
          source: incidents.source,
          severity: incidents.severity,
          status: incidents.status,
          eventCount: incidents.eventCount,
          firstSeenAt: incidents.firstSeenAt,
          lastSeenAt: incidents.lastSeenAt,
          resolvedAt: incidents.resolvedAt,
          projectId: projects.id,
          projectName: projects.name,
          assigneeId: users.id,
          assigneeName: users.name,
        })
        .from(incidents)
        .innerJoin(projects, eq(incidents.projectId, projects.id))
        .leftJoin(users, eq(incidents.assigneeId, users.id))
        .where(where)
        .orderBy(desc(incidents.lastSeenAt))
        .limit(100),
      db.select({ value: count() }).from(incidents).where(where),
    ]);
    return { incidents: rows, total: total[0]?.value ?? 0 };
  },

  async getIncident(organizationId: string, incidentId: string) {
    const [incident] = await db
      .select({
        id: incidents.id,
        title: incidents.title,
        message: incidents.message,
        source: incidents.source,
        severity: incidents.severity,
        status: incidents.status,
        eventCount: incidents.eventCount,
        firstSeenAt: incidents.firstSeenAt,
        lastSeenAt: incidents.lastSeenAt,
        resolvedAt: incidents.resolvedAt,
        projectId: projects.id,
        projectName: projects.name,
        assigneeId: users.id,
        assigneeName: users.name,
      })
      .from(incidents)
      .innerJoin(projects, eq(incidents.projectId, projects.id))
      .leftJoin(users, eq(incidents.assigneeId, users.id))
      .where(and(eq(incidents.id, incidentId), eq(incidents.organizationId, organizationId)))
      .limit(1);
    if (!incident) return undefined;
    const events = await db
      .select()
      .from(telemetryEvents)
      .where(eq(telemetryEvents.incidentId, incidentId))
      .orderBy(desc(telemetryEvents.occurredAt))
      .limit(25);
    return { ...incident, events };
  },

  updateIncident(
    organizationId: string,
    incidentId: string,
    updates: {
      status?: "open" | "acknowledged" | "resolved" | "ignored";
      assigneeId?: string | null;
    },
  ) {
    return db
      .update(incidents)
      .set({
        ...updates,
        resolvedAt:
          updates.status === "resolved"
            ? new Date()
            : updates.status
              ? null
              : undefined,
      })
      .where(and(eq(incidents.id, incidentId), eq(incidents.organizationId, organizationId)))
      .returning();
  },

  async listLogs(organizationId: string, filters: LogQuery) {
    const where = logConditions(organizationId, filters);
    const [rows, total] = await Promise.all([
      db
        .select({
          id: telemetryEvents.id,
          level: telemetryEvents.level,
          environment: telemetryEvents.environment,
          message: telemetryEvents.message,
          source: telemetryEvents.source,
          payload: telemetryEvents.payload,
          occurredAt: telemetryEvents.occurredAt,
          incidentId: telemetryEvents.incidentId,
          projectId: projects.id,
          projectName: projects.name,
        })
        .from(telemetryEvents)
        .innerJoin(projects, eq(telemetryEvents.projectId, projects.id))
        .where(where)
        .orderBy(desc(telemetryEvents.occurredAt))
        .limit(100),
      db.select({ value: count() }).from(telemetryEvents).where(where),
    ]);
    return { logs: rows, total: total[0]?.value ?? 0 };
  },

  async listProjects(organizationId: string) {
    const rows = await db
      .select({
        id: projects.id,
        name: projects.name,
        slug: projects.slug,
        description: projects.description,
        createdAt: projects.createdAt,
        events24h: count(telemetryEvents.id),
      })
      .from(projects)
      .leftJoin(
        telemetryEvents,
        and(
          eq(telemetryEvents.projectId, projects.id),
          gte(telemetryEvents.occurredAt, new Date(Date.now() - 24 * 60 * 60 * 1000)),
        ),
      )
      .where(eq(projects.organizationId, organizationId))
      .groupBy(projects.id)
      .orderBy(desc(projects.createdAt));

    const openCounts = await db
      .select({ projectId: incidents.projectId, count: count() })
      .from(incidents)
      .where(
        and(
          eq(incidents.organizationId, organizationId),
          inArray(incidents.status, ["open", "acknowledged"]),
        ),
      )
      .groupBy(incidents.projectId);

    return rows.map((project) => ({
      ...project,
      openIncidents: openCounts.find((row) => row.projectId === project.id)?.count ?? 0,
    }));
  },

  async getProject(organizationId: string, projectId: string) {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.organizationId, organizationId)))
      .limit(1);
    return project;
  },

  getProjectForApiKey(projectId: string) {
    return db.query.projects.findFirst({
      where: eq(projects.id, projectId),
      columns: { id: true, organizationId: true },
    });
  },

  async deleteProject(organizationId: string, projectId: string) {
    const [project] = await db
      .delete(projects)
      .where(and(eq(projects.id, projectId), eq(projects.organizationId, organizationId)))
      .returning({ id: projects.id });
    return project;
  },

  listMembers(organizationId: string) {
    return db
      .select({
        id: memberships.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        role: memberships.role,
      })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(eq(memberships.organizationId, organizationId));
  },

  async createApiKey(projectId: string, name: string, token: string, keyHash: string) {
    const [key] = await db
      .insert(apiKeys)
      .values({ projectId, name, prefix: token.slice(0, 20), keyHash })
      .returning({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, createdAt: apiKeys.createdAt });
    if (!key) throw new Error("API key insert returned no row");
    return key;
  },

  listApiKeys(projectId: string) {
    return db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        createdAt: apiKeys.createdAt,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.projectId, projectId))
      .orderBy(desc(apiKeys.createdAt));
  },

  revokeApiKey(projectId: string, keyId: string) {
    return db
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(apiKeys.projectId, projectId), eq(apiKeys.id, keyId), isNull(apiKeys.revokedAt)),
      )
      .returning({ id: apiKeys.id });
  },

  findApiKey(keyHash: string) {
    return db.query.apiKeys.findFirst({
      where: and(eq(apiKeys.keyHash, keyHash), isNull(apiKeys.revokedAt)),
    });
  },

  async useApiKey(keyId: string) {
    await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, keyId));
  },

  async ingestEvent(input: {
    organizationId: string;
    projectId: string;
    fingerprint: string;
    title: string;
    message: string;
    source: string;
    severity: "critical" | "high" | "medium" | "low";
    level: "info" | "warn" | "error" | "fatal";
    environment: "production" | "staging" | "development";
    payload: Record<string, unknown>;
    occurredAt: Date;
  }) {
    return db.transaction(async (transaction) => {
      const [incident] = await transaction
        .insert(incidents)
        .values({
          organizationId: input.organizationId,
          projectId: input.projectId,
          fingerprint: input.fingerprint,
          title: input.title,
          message: input.message,
          source: input.source,
          severity: input.severity,
          status: "open",
          eventCount: 1,
          firstSeenAt: input.occurredAt,
          lastSeenAt: input.occurredAt,
        })
        .onConflictDoUpdate({
          target: [incidents.projectId, incidents.fingerprint],
          set: {
            title: input.title,
            message: input.message,
            source: input.source,
            severity: input.severity,
            status: "open",
            eventCount: sql`${incidents.eventCount} + 1`,
            lastSeenAt: input.occurredAt,
            resolvedAt: null,
          },
        })
        .returning();
      if (!incident) throw new Error("Incident upsert returned no row");

      const [event] = await transaction
        .insert(telemetryEvents)
        .values({
          organizationId: input.organizationId,
          projectId: input.projectId,
          incidentId: input.level === "error" || input.level === "fatal" ? incident.id : null,
          level: input.level,
          environment: input.environment,
          message: input.message,
          source: input.source,
          payload: input.payload,
          occurredAt: input.occurredAt,
        })
        .returning({ id: telemetryEvents.id });
      if (!event) throw new Error("Telemetry event insert returned no row");

      if (incident.eventCount === 1) {
        const organizationMembers = await transaction
          .select({ userId: memberships.userId })
          .from(memberships)
          .where(eq(memberships.organizationId, input.organizationId));
        if (organizationMembers.length > 0) {
          await transaction.insert(notifications).values(
            organizationMembers.map(({ userId }) => ({
              organizationId: input.organizationId,
              userId,
              incidentId: incident.id,
              message: `New ${incident.severity} incident: ${incident.title}`,
            })),
          );
        }
      }

      return { incidentId: incident.id, eventId: event.id, isNew: incident.eventCount === 1 };
    });
  },

  async listNotifications(organizationId: string, userId: string) {
    return db
      .select({
        id: notifications.id,
        message: notifications.message,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
        incidentId: incidents.id,
        severity: incidents.severity,
      })
      .from(notifications)
      .leftJoin(incidents, eq(notifications.incidentId, incidents.id))
      .where(
        and(eq(notifications.organizationId, organizationId), eq(notifications.userId, userId)),
      )
      .orderBy(desc(notifications.createdAt))
      .limit(100);
  },

  async markNotificationRead(organizationId: string, userId: string, notificationId?: string) {
    return db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.organizationId, organizationId),
          eq(notifications.userId, userId),
          notificationId ? eq(notifications.id, notificationId) : isNull(notifications.readAt),
        ),
      )
      .returning({ id: notifications.id });
  },
};
