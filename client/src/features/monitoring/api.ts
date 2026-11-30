import { http } from "../../shared/lib/http.js";
import type {
  DashboardData,
  Incident,
  IncidentFilters,
  LogFilters,
  NotificationSettings,
  Project,
  ProjectApiKey,
  TelemetryEvent,
  WorkspaceData,
  WorkspaceMember,
  WorkspaceNotification,
} from "./types.js";

interface Response<T> {
  data: T;
}

export const monitoringApi = {
  async workspace(): Promise<WorkspaceData> {
    const response = await http.get<Response<WorkspaceData>>("/workspace");
    return response.data.data;
  },

  async organizations() {
    const response = await http.get<Response<{ organizations: WorkspaceData["organization"][] }>>(
      "/organizations",
    );
    return response.data.data.organizations;
  },

  async createOrganization(name: string) {
    const response = await http.post<Response<{ organization: WorkspaceData["organization"] }>>(
      "/organizations",
      { name },
    );
    return response.data.data.organization;
  },

  async dashboard(): Promise<DashboardData> {
    const response = await http.get<Response<DashboardData>>("/dashboard");
    return response.data.data;
  },

  async incidents(filters: IncidentFilters = {}) {
    const response = await http.get<
      Response<{ incidents: Incident[]; total: number }>
    >("/incidents", { params: filters });
    return response.data.data;
  },

  async incident(id: string) {
    const response = await http.get<Response<{ incident: Incident & { events: TelemetryEvent[] } }>>(
      `/incidents/${id}`,
    );
    return response.data.data.incident;
  },

  async updateIncident(
    id: string,
    updates: { status?: Incident["status"]; assigneeId?: string | null },
  ) {
    const response = await http.patch<Response<{ incident: Incident }>>(`/incidents/${id}`, updates);
    return response.data.data.incident;
  },

  async logs(filters: LogFilters = {}) {
    const response = await http.get<Response<{ logs: TelemetryEvent[]; total: number }>>("/logs", {
      params: filters,
    });
    return response.data.data;
  },

  async projects() {
    const response = await http.get<Response<{ projects: Project[] }>>("/projects");
    return response.data.data.projects;
  },

  async project(id: string) {
    const response = await http.get<Response<{ project: Project }>>(`/projects/${id}`);
    return response.data.data.project;
  },

  async createProject(name: string, description: string) {
    const response = await http.post<Response<{ project: Project }>>("/projects", {
      name,
      description,
    });
    return response.data.data.project;
  },

  async deleteProject(id: string, confirmName: string) {
    await http.delete(`/projects/${id}`, { data: { confirmName } });
  },

  async apiKeys(projectId: string) {
    const response = await http.get<Response<{ keys: ProjectApiKey[] }>>(
      `/projects/${projectId}/api-keys`,
    );
    return response.data.data.keys;
  },

  async createApiKey(projectId: string, name: string) {
    const response = await http.post<Response<{ key: ProjectApiKey }>>(
      `/projects/${projectId}/api-keys`,
      { name },
    );
    return response.data.data.key;
  },

  async revokeApiKey(projectId: string, keyId: string) {
    await http.delete(`/projects/${projectId}/api-keys/${keyId}`);
  },

  async members() {
    const response = await http.get<Response<{ members: WorkspaceMember[] }>>("/members");
    return response.data.data.members;
  },

  async inviteMember(email: string, role: WorkspaceMember["role"]) {
    const response = await http.post<Response<{ member: WorkspaceMember }>>("/members", {
      email,
      role,
    });
    return response.data.data.member;
  },

  async updateMember(userId: string, role: WorkspaceMember["role"]) {
    const response = await http.patch<Response<{ member: WorkspaceMember }>>(
      `/members/${userId}`,
      { role },
    );
    return response.data.data.member;
  },

  async removeMember(userId: string) {
    await http.delete(`/members/${userId}`);
  },

  async notifications() {
    const response = await http.get<Response<{ notifications: WorkspaceNotification[] }>>(
      "/notifications",
    );
    return response.data.data.notifications;
  },

  async markNotificationsRead(notificationId?: string) {
    await http.patch("/notifications/read", { notificationId });
  },

  async updateOrganization(name: string, retentionDays: number) {
    const response = await http.patch<Response<{ organization: WorkspaceData["organization"] }>>(
      "/organization",
      { name, retentionDays },
    );
    return response.data.data.organization;
  },

  async deleteOrganization(confirmName: string) {
    await http.delete("/organization", { data: { confirmName } });
  },

  async updateNotificationSettings(settings: NotificationSettings) {
    const response = await http.patch<Response<{ notificationSettings: NotificationSettings }>>(
      "/notification-settings",
      settings,
    );
    return response.data.data.notificationSettings;
  },
};
