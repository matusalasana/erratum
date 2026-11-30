import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { db, pool } from "./index.js";
import {
  incidents,
  memberships,
  notifications,
  organizations,
  projects,
  telemetryEvents,
  users,
} from "./schema.js";
import { getEventFingerprint } from "../features/monitoring/fingerprint.js";

const email = (process.env.SEED_DEMO_EMAIL ?? "demo@erratum.dev").trim().toLowerCase();
const password = process.env.SEED_DEMO_PASSWORD;

async function seed(): Promise<void> {
  if (!password || password.length < 12 || password.length > 72) {
    throw new Error("Set SEED_DEMO_PASSWORD to a 12–72 character value before running the seed.");
  }

  const [createdUser] = await db
    .insert(users)
    .values({
      email,
      name: "Alex Rivera",
      passwordHash: await bcrypt.hash(password, 12),
    })
    .onConflictDoNothing({ target: users.email })
    .returning();
  const user = createdUser ?? await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) throw new Error("Could not create or load demo user");

  const [createdOrganization] = await db
    .insert(organizations)
    .values({ name: "Acme Corp", slug: "acme-corp" })
    .onConflictDoNothing({ target: organizations.slug })
    .returning();
  const organization =
    createdOrganization ??
    (await db.query.organizations.findFirst({ where: eq(organizations.slug, "acme-corp") }));
  if (!organization) throw new Error("Could not create or load demo organization");

  await db
    .insert(memberships)
    .values({ organizationId: organization.id, userId: user.id, role: "admin" })
    .onConflictDoNothing();

  const projectNames = [
    { name: "Payment API", slug: "payment-api", description: "Core checkout and payment services." },
    { name: "Web App", slug: "web-app", description: "Customer-facing application." },
    { name: "Auth Service", slug: "auth-service", description: "Authentication and session services." },
  ];
  const seededProjects = [];
  for (const project of projectNames) {
    const [created] = await db
      .insert(projects)
      .values({ ...project, organizationId: organization.id })
      .onConflictDoNothing()
      .returning();
    const existing = created ?? await db.query.projects.findFirst({
      where: and(eq(projects.organizationId, organization.id), eq(projects.slug, project.slug)),
    });
    if (existing) seededProjects.push(existing);
  }

  const samples = [
    {
      project: "Payment API",
      message: "TypeError: Cannot read properties of undefined (reading 'userId')",
      source: "controllers/checkout.ts:142",
      level: "fatal" as const,
      environment: "production" as const,
      severity: "critical" as const,
      status: "open" as const,
      count: 512,
      hoursAgo: 3,
      stack: "at processPaymentHandler (controllers/checkout.ts:142:24)\nat async dispatchOrderEvent (services/orders.ts:88:12)",
    },
    {
      project: "Payment API",
      message: "ECONNREFUSED 127.0.0.1:5432 — Postgres connection pool exhausted",
      source: "db/pool.ts:88",
      level: "error" as const,
      environment: "production" as const,
      severity: "critical" as const,
      status: "acknowledged" as const,
      count: 1290,
      hoursAgo: 5,
      stack: "at Connection.connect (node_modules/pg/lib/connection.js:88:10)",
    },
    {
      project: "Web App",
      message: "RateLimitExceededError: Stripe webhook ingestion throttled",
      source: "webhooks/stripe.ts:29",
      level: "error" as const,
      environment: "production" as const,
      severity: "high" as const,
      status: "open" as const,
      count: 418,
      hoursAgo: 8,
      stack: "at verifyWebhook (webhooks/stripe.ts:29:15)",
    },
    {
      project: "Auth Service",
      message: "RedisTimeoutException: Cluster node 10.0.2.14 unreachable",
      source: "cache/redis.ts:104",
      level: "warn" as const,
      environment: "staging" as const,
      severity: "medium" as const,
      status: "resolved" as const,
      count: 284,
      hoursAgo: 28,
      stack: "at RedisCluster.get (cache/redis.ts:104:9)",
    },
  ];

  for (const sample of samples) {
    const project = seededProjects.find((entry) => entry.name === sample.project);
    if (!project) continue;
    const fingerprint = getEventFingerprint(sample.message, sample.source);
    const existing = await db.query.incidents.findFirst({
      where: and(eq(incidents.projectId, project.id), eq(incidents.fingerprint, fingerprint)),
    });
    if (existing) continue;
    const firstSeenAt = new Date(Date.now() - sample.hoursAgo * 60 * 60 * 1000);
    const lastSeenAt = new Date(firstSeenAt.getTime() + 10 * 60 * 1000);
    const [incident] = await db
      .insert(incidents)
      .values({
        organizationId: organization.id,
        projectId: project.id,
        fingerprint,
        title: sample.message,
        message: sample.message,
        source: sample.source,
        severity: sample.severity,
        status: sample.status,
        eventCount: sample.count,
        firstSeenAt,
        lastSeenAt,
        resolvedAt: sample.status === "resolved" ? lastSeenAt : null,
        assigneeId: sample.status === "acknowledged" ? user.id : null,
      })
      .returning();
    if (!incident) throw new Error(`Could not seed incident: ${sample.message}`);
    await db.insert(telemetryEvents).values({
      organizationId: organization.id,
      projectId: project.id,
      incidentId: incident.id,
      level: sample.level,
      environment: sample.environment,
      message: sample.message,
      source: sample.source,
      payload: { stack: sample.stack },
      occurredAt: lastSeenAt,
    });
    if (sample.status === "open") {
      await db.insert(notifications).values({
        organizationId: organization.id,
        userId: user.id,
        incidentId: incident.id,
        message: `New ${sample.severity} incident: ${sample.message}`,
      });
    }
  }

  console.info(`Seeded demo workspace for ${email}`);
}

void seed()
  .catch((error: unknown) => {
    console.error("Database seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
