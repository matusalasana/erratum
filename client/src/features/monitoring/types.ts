import type { OrganizationMembership } from "../auth/types.js";

export type WorkspaceOrganization = OrganizationMembership;

export interface NotificationSettings {
  inApp: boolean;
  email: boolean;
  slack: boolean;
  webhook: boolean;
}

export interface Incident {
  id: string;
  title: string;
  message: string;
  source: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "acknowledged" | "resolved" | "ignored";
  eventCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
  resolvedAt: string | null;
  projectId: string;
  projectName: string;
  assigneeId: string | null;
  assigneeName: string | null;
}

export interface TelemetryEvent {
  id: string;
  level: "info" | "warn" | "error" | "fatal";
  environment: "production" | "staging" | "development";
  message: string;
  source: string;
  payload: Record<string, unknown>;
  occurredAt: string;
  incidentId: string | null;
  projectId: string;
  projectName: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
  events24h: number;
  openIncidents: number;
}

export interface ProjectApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  token?: string;
}

export interface WorkspaceMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: "admin" | "developer";
  joinedAt: string;
}

export interface WorkspaceNotification {
  id: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  incidentId: string | null;
  severity: Incident["severity"] | null;
}

export interface DashboardData {
  activeIncidents: number;
  criticalIncidents: number;
  eventsLast24Hours: number;
  resolvedLast24Hours: number;
  projectCount: number;
  latestIncidents: Array<Pick<
    Incident,
    "id" | "title" | "severity" | "status" | "eventCount" | "lastSeenAt" | "projectName"
  >>;
  hourlyEvents: Array<{ hour: string; value: number }>;
  projectBreakdown: Array<{ projectId: string; projectName: string; eventCount: number }>;
}

export interface IncidentFilters {
  search?: string;
  status?: Incident["status"];
  severity?: Incident["severity"];
  projectId?: string;
}

export interface LogFilters {
  search?: string;
  level?: TelemetryEvent["level"];
  environment?: TelemetryEvent["environment"];
  projectId?: string;
}

export interface WorkspaceData {
  organization: WorkspaceOrganization;
  role: "admin" | "developer";
}
