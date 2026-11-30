import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  memberships,
  organizations,
  projects,
  users,
} from "../../db/schema.js";

export const workspaceRepository = {
  listOrganizations(userId: string) {
    return db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        retentionDays: organizations.retentionDays,
        notificationSettings: organizations.notificationSettings,
        role: memberships.role,
        createdAt: organizations.createdAt,
      })
      .from(memberships)
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
      .where(eq(memberships.userId, userId))
      .orderBy(desc(organizations.createdAt));
  },

  findMembership(userId: string, organizationId: string) {
    return db.query.memberships.findFirst({
      where: and(
        eq(memberships.userId, userId),
        eq(memberships.organizationId, organizationId),
      ),
    });
  },

  async createOrganization(userId: string, name: string) {
    const slug = name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    return db.transaction(async (transaction) => {
      const [organization] = await transaction
        .insert(organizations)
        .values({ name, slug })
        .returning();
      if (!organization) throw new Error("Organization insert returned no row");
      await transaction.insert(memberships).values({
        organizationId: organization.id,
        userId,
        role: "admin",
      });
      return { ...organization, role: "admin" as const };
    });
  },

  async getOrganization(id: string) {
    return db.query.organizations.findFirst({ where: eq(organizations.id, id) });
  },

  async updateOrganization(id: string, name: string, retentionDays: number) {
    const [organization] = await db
      .update(organizations)
      .set({ name, retentionDays, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return organization;
  },

  async updateNotificationSettings(
    id: string,
    notificationSettings: {
      inApp: boolean;
      email: boolean;
      slack: boolean;
      webhook: boolean;
    },
  ) {
    const [organization] = await db
      .update(organizations)
      .set({ notificationSettings, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning({ notificationSettings: organizations.notificationSettings });
    return organization?.notificationSettings;
  },

  deleteOrganization(id: string) {
    return db.delete(organizations).where(eq(organizations.id, id));
  },

  async listProjects(organizationId: string) {
    return db
      .select()
      .from(projects)
      .where(eq(projects.organizationId, organizationId))
      .orderBy(desc(projects.createdAt));
  },

  async createProject(
    organizationId: string,
    name: string,
    description: string,
  ) {
    const slug = name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const [project] = await db
      .insert(projects)
      .values({ organizationId, name, slug, description })
      .returning();
    if (!project) throw new Error("Project insert returned no row");
    return project;
  },

  async listMembers(organizationId: string) {
    return db
      .select({
        id: memberships.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        role: memberships.role,
        joinedAt: memberships.createdAt,
      })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(eq(memberships.organizationId, organizationId))
      .orderBy(desc(memberships.createdAt));
  },

  findUserByEmail(email: string) {
    return db.query.users.findFirst({ where: eq(users.email, email) });
  },

  findMember(organizationId: string, userId: string) {
    return db.query.memberships.findFirst({
      where: and(
        eq(memberships.organizationId, organizationId),
        eq(memberships.userId, userId),
      ),
    });
  },

  async addMember(organizationId: string, userId: string, role: "admin" | "developer") {
    const [membership] = await db
      .insert(memberships)
      .values({ organizationId, userId, role })
      .returning();
    return membership;
  },

  async updateMember(organizationId: string, userId: string, role: "admin" | "developer") {
    const [membership] = await db
      .update(memberships)
      .set({ role })
      .where(
        and(
          eq(memberships.organizationId, organizationId),
          eq(memberships.userId, userId),
        ),
      )
      .returning();
    return membership;
  },

  async removeMember(organizationId: string, userId: string) {
    const [membership] = await db
      .delete(memberships)
      .where(
        and(
          eq(memberships.organizationId, organizationId),
          eq(memberships.userId, userId),
        ),
      )
      .returning();
    return membership;
  },

  async countAdmins(organizationId: string) {
    const admins = await db.query.memberships.findMany({
      where: and(
        eq(memberships.organizationId, organizationId),
        eq(memberships.role, "admin"),
      ),
      columns: { id: true },
    });
    return admins.length;
  },
};
