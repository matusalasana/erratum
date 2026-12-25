import { createHash, randomBytes } from "node:crypto";
import { HttpError } from "../../shared/http-error.js";
import { getEventFingerprint } from "./fingerprint.js";
import { workspaceRepository } from "../workspace/workspace.repository.js";
import { workspaceService } from "../workspace/workspace.service.js";
import { monitoringRepository } from "./monitoring.repository.js";
import type {
  IncidentQuery,
  IngestEventInput,
  LogQuery,
} from "./monitoring.validation.js";

const getRandomBytes = () => randomBytes(32);

function getIncidentTitle(message: string): string {
  const firstLine = (message.split(/\r?\n/, 1)[0] ?? message).trim();
  return firstLine.length > 160 ? `${firstLine.slice(0, 157)}...` : firstLine;
}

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

export const monitoringService = {
  dashboard(organizationId: string | undefined) {
    return monitoringRepository.dashboard(requireOrganizationId(organizationId));
  },

  listIncidents(organizationId: string | undefined, filters: IncidentQuery) {
    return monitoringRepository.listIncidents(requireOrganizationId(organizationId), filters);
  },

  async getIncident(organizationId: string | undefined, incidentId: string) {
    const incident = await monitoringRepository.getIncident(
      requireOrganizationId(organizationId),
      incidentId,
    );
    if (!incident) throw new HttpError(404, "Incident not found", "INCIDENT_NOT_FOUND");
    return incident;
  },

  async updateIncident(
    organizationId: string | undefined,
    incidentId: string,
    updates: {
      status?: "open" | "acknowledged" | "resolved" | "ignored";
      assigneeId?: string | null;
    },
  ) {
    const id = requireOrganizationId(organizationId);
    if (updates.assigneeId) {
      const membership = await workspaceRepository.findMember(id, updates.assigneeId);
      if (!membership) throw new HttpError(400, "Assignee is not an organization member", "INVALID_ASSIGNEE");
    }
    const [incident] = await monitoringRepository.updateIncident(id, incidentId, updates);
    if (!incident) throw new HttpError(404, "Incident not found", "INCIDENT_NOT_FOUND");
    return incident;
  },

  listLogs(organizationId: string | undefined, filters: LogQuery) {
    return monitoringRepository.listLogs(requireOrganizationId(organizationId), filters);
  },

  listProjects(organizationId: string | undefined) {
    return monitoringRepository.listProjects(requireOrganizationId(organizationId));
  },

  async createProject(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    name: string,
    description: string,
  ) {
    return workspaceService.createProject(organizationId, role, name, description);
  },

  async getProject(organizationId: string | undefined, projectId: string) {
    const project = await monitoringRepository.getProject(
      requireOrganizationId(organizationId),
      projectId,
    );
    if (!project) throw new HttpError(404, "Project not found", "PROJECT_NOT_FOUND");
    return project;
  },

  async deleteProject(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    projectId: string,
    typedName: string,
  ) {
    requireAdmin(role);
    const project = await this.getProject(organizationId, projectId);
    if (typedName !== project.name) {
      throw new HttpError(400, "Project name does not match", "CONFIRMATION_MISMATCH");
    }
    await monitoringRepository.deleteProject(requireOrganizationId(organizationId), projectId);
  },

  async createApiKey(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    projectId: string,
    name: string,
  ) {
    requireAdmin(role);
    const project = await this.getProject(organizationId, projectId);
    const token = () => `erm_live_${getRandomBytes().toString("hex")}`;
    const keyHash = createHash("sha256").update(token()).digest("hex");
    const key = await monitoringRepository.createApiKey(project.id, name, token(), keyHash);
    return { ...key, token: token() };
  },

  async listApiKeys(organizationId: string | undefined, projectId: string) {
    const project = await this.getProject(organizationId, projectId);
    return monitoringRepository.listApiKeys(project.id);
  },

  async revokeApiKey(
    organizationId: string | undefined,
    role: "admin" | "developer" | undefined,
    projectId: string,
    keyId: string,
  ) {
    requireAdmin(role);
    const project = await this.getProject(organizationId, projectId);
    const [revoked] = await monitoringRepository.revokeApiKey(project.id, keyId);
    if (!revoked) throw new HttpError(404, "Active API key not found", "API_KEY_NOT_FOUND");
  },

  async ingestEvent(token: string | undefined, input: IngestEventInput) {
    if (!token?.startsWith("erm_live_")) {
      throw new HttpError(401, "A valid project API key is required", "INVALID_API_KEY");
    }
    const keyHash = createHash("sha256").update(token).digest("hex");
    const apiKey = await monitoringRepository.findApiKey(keyHash);
    if (!apiKey) throw new HttpError(401, "A valid project API key is required", "INVALID_API_KEY");
    if (apiKey.projectId !== input.projectId) {
      throw new HttpError(403, "This API key is not scoped to the requested project", "PROJECT_KEY_MISMATCH");
    }
    const project = await monitoringRepository.getProjectForApiKey(apiKey.projectId);
    if (!project) throw new HttpError(404, "Project not found", "PROJECT_NOT_FOUND");

    await monitoringRepository.useApiKey(apiKey.id);
    const severity =
      input.level === "fatal"
        ? "critical"
        : input.level === "error"
          ? "high"
          : input.level === "warn"
            ? "medium"
            : "low";
    return monitoringRepository.ingestEvent({
      organizationId: project.organizationId,
      projectId: apiKey.projectId,
      fingerprint: getEventFingerprint(input.message, input.source),
      title: getIncidentTitle(input.message),
      message: input.message,
      source: input.source,
      severity,
      level: input.level,
      environment: input.environment,
      payload: input.payload,
      occurredAt: input.timestamp ? new Date(input.timestamp) : new Date(),
    });
  },

  listMembers(organizationId: string | undefined) {
    return monitoringRepository.listMembers(requireOrganizationId(organizationId));
  },

  listNotifications(organizationId: string | undefined, userId: string) {
    return monitoringRepository.listNotifications(requireOrganizationId(organizationId), userId);
  },

  async markNotificationRead(
    organizationId: string | undefined,
    userId: string,
    notificationId?: string,
  ) {
    const updated = await monitoringRepository.markNotificationRead(
      requireOrganizationId(organizationId),
      userId,
      notificationId,
    );
    if (notificationId && updated.length === 0) {
      throw new HttpError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
    }
  },
};
