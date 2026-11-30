import { HttpError } from "../../shared/http-error.js";
import { workspaceRepository } from "./workspace.repository.js";

function requireOrganizationId(organizationId: string | undefined): string {
  if (!organizationId) {
    throw new HttpError(404, "Create or select an organization to continue", "ORGANIZATION_REQUIRED");
  }
  return organizationId;
}

function requireAdmin(role: "admin" | "developer" | undefined): void {
  if (role !== "admin") {
    throw new HttpError(403, "Organization admin access is required", "FORBIDDEN");
  }
}

function mapConflict(error: unknown, subject: string): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    throw new HttpError(409, `A ${subject} with that name already exists`, "NAME_IN_USE");
  }
  throw error;
}

export const workspaceService = {
  listOrganizations(userId: string) {
    return workspaceRepository.listOrganizations(userId);
  },

  async getOrganization(userId: string, organizationId?: string) {
    const organizationsForUser = await workspaceRepository.listOrganizations(userId);
    const selected = organizationId
      ? organizationsForUser.find((organization) => organization.id === organizationId)
      : organizationsForUser[0];
    if (!selected) {
      if (organizationId) {
        throw new HttpError(404, "Organization not found", "ORGANIZATION_NOT_FOUND");
      }
      throw new HttpError(404, "Create an organization to continue", "ORGANIZATION_REQUIRED");
    }
    return selected;
  },

  async requireMembership(userId: string, organizationId?: string) {
    const organization = await this.getOrganization(userId, organizationId);
    const membership = await workspaceRepository.findMembership(userId, organization.id);
    if (!membership) throw new HttpError(403, "Organization access denied", "FORBIDDEN");
    return { organization, role: membership.role };
  },

  async createOrganization(userId: string, name: string) {
    try {
      return await workspaceRepository.createOrganization(userId, name);
    } catch (error) {
      mapConflict(error, "organization");
    }
  },

  async updateOrganization(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    name: string,
    retentionDays: number,
  ) {
    requireAdmin(role);
    const id = requireOrganizationId(organizationId);
    const organization = await workspaceRepository.updateOrganization(id, name, retentionDays);
    if (!organization) throw new HttpError(404, "Organization not found", "ORGANIZATION_NOT_FOUND");
    return organization;
  },

  async deleteOrganization(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    typedName: string,
  ) {
    requireAdmin(role);
    const id = requireOrganizationId(organizationId);
    const organization = await workspaceRepository.getOrganization(id);
    if (!organization) throw new HttpError(404, "Organization not found", "ORGANIZATION_NOT_FOUND");
    if (typedName !== organization.name) {
      throw new HttpError(400, "Organization name does not match", "CONFIRMATION_MISMATCH");
    }
    await workspaceRepository.deleteOrganization(id);
  },

  async createProject(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    name: string,
    description: string,
  ) {
    requireAdmin(role);
    try {
      return await workspaceRepository.createProject(
        requireOrganizationId(organizationId),
        name,
        description,
      );
    } catch (error) {
      mapConflict(error, "project");
    }
  },

  async inviteMember(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    email: string,
    memberRole: "admin" | "developer",
  ) {
    requireAdmin(role);
    const id = requireOrganizationId(organizationId);
    const user = await workspaceRepository.findUserByEmail(email);
    if (!user) {
      throw new HttpError(
        404,
        "That account is not registered yet. The user must sign up before joining this organization.",
        "USER_NOT_FOUND",
      );
    }
    if (await workspaceRepository.findMember(id, user.id)) {
      throw new HttpError(409, "This user is already a member", "MEMBER_EXISTS");
    }
    await workspaceRepository.addMember(id, user.id, memberRole);
    return { id: user.id, name: user.name, email: user.email, role: memberRole };
  },

  listMembers(organizationId: string | undefined) {
    return workspaceRepository.listMembers(requireOrganizationId(organizationId));
  },

  async updateMember(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    userId: string,
    memberRole: "admin" | "developer",
  ) {
    requireAdmin(role);
    const id = requireOrganizationId(organizationId);
    const target = await workspaceRepository.findMember(id, userId);
    if (!target) throw new HttpError(404, "Member not found", "MEMBER_NOT_FOUND");
    if (target.role === "admin" && memberRole !== "admin") {
      if ((await workspaceRepository.countAdmins(id)) <= 1) {
        throw new HttpError(409, "An organization must have at least one admin", "LAST_ADMIN");
      }
    }
    return workspaceRepository.updateMember(id, userId, memberRole);
  },

  async removeMember(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    actingUserId: string,
    userId: string,
  ) {
    requireAdmin(role);
    const id = requireOrganizationId(organizationId);
    const target = await workspaceRepository.findMember(id, userId);
    if (!target) throw new HttpError(404, "Member not found", "MEMBER_NOT_FOUND");
    if (target.role === "admin" && (await workspaceRepository.countAdmins(id)) <= 1) {
      throw new HttpError(409, "An organization must have at least one admin", "LAST_ADMIN");
    }
    if (actingUserId === userId && target.role === "admin" && (await workspaceRepository.countAdmins(id)) <= 1) {
      throw new HttpError(409, "Transfer admin access before leaving this organization", "LAST_ADMIN");
    }
    await workspaceRepository.removeMember(id, userId);
  },

  async updateNotificationSettings(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    settings: { inApp: boolean; email: boolean; slack: boolean; webhook: boolean },
  ) {
    requireAdmin(role);
    const notificationSettings = await workspaceRepository.updateNotificationSettings(
      requireOrganizationId(organizationId),
      settings,
    );
    if (!notificationSettings) {
      throw new HttpError(404, "Organization not found", "ORGANIZATION_NOT_FOUND");
    }
    return notificationSettings;
  },
};
