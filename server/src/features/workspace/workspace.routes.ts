import { Router, type Request } from "express";
import { z } from "zod";
import { asyncHandler } from "../../shared/async-handler.js";
import { HttpError } from "../../shared/http-error.js";
import { requireAuth } from "../auth/index.js";
import { validateBody } from "../../shared/validate-body.js";
import { monitoringService } from "../monitoring/monitoring.service.js";
import {
  createApiKeySchema,
  incidentQuerySchema,
  ingestEventSchema,
  logQuerySchema,
  updateIncidentSchema,
} from "../monitoring/monitoring.validation.js";
import { workspaceService } from "./workspace.service.js";
import {
  createOrganizationSchema,
  createProjectSchema,
  notificationSettingsSchema as workspaceNotificationSettingsSchema,
  inviteMemberSchema as workspaceInviteMemberSchema,
  updateMemberSchema,
  updateOrganizationSchema,
} from "./workspace.validation.js";

export const workspaceRouter = Router();

function currentUserId(request: Express.Request): string {
  if (!request.authUserId) {
    throw new HttpError(401, "Authentication required", "UNAUTHENTICATED");
  }
  return request.authUserId;
}

function currentOrganizationId(request: Express.Request): string {
  if (!request.organizationId) {
    throw new HttpError(404, "Create or select an organization to continue", "ORGANIZATION_REQUIRED");
  }
  return request.organizationId;
}

function pathId(request: Request, name: string): string {
  const parsed = z.string().uuid().safeParse(request.params[name]);
  if (!parsed.success) throw new HttpError(400, `Invalid ${name}`, "VALIDATION_ERROR");
  return parsed.data;
}

workspaceRouter.use(requireAuth);

workspaceRouter.get(
  "/organizations",
  asyncHandler(async (request, response) => {
    const organizations = await workspaceService.listOrganizations(currentUserId(request));
    response.json({ data: { organizations } });
  }),
);

workspaceRouter.post(
  "/organizations",
  validateBody(createOrganizationSchema),
  asyncHandler(async (request, response) => {
    const organization = await workspaceService.createOrganization(
      currentUserId(request),
      request.body.name,
    );
    response.status(201).json({ data: { organization } });
  }),
);

workspaceRouter.use(
  asyncHandler(async (request, _response, next) => {
    const requestedOrganizationId = request.get("x-organization-id");
    if (requestedOrganizationId && !z.string().uuid().safeParse(requestedOrganizationId).success) {
      throw new HttpError(400, "Invalid organization ID", "VALIDATION_ERROR");
    }
    const { organization, role } = await workspaceService.requireMembership(
      currentUserId(request),
      requestedOrganizationId || undefined,
    );
    request.organizationId = organization.id;
    request.organizationRole = role;
    next();
  }),
);

workspaceRouter.get("/workspace", asyncHandler(async (request, response) => {
  const { organization, role } = await workspaceService.requireMembership(
    currentUserId(request),
    currentOrganizationId(request),
  );
  response.json({ data: { organization, role } });
}));

workspaceRouter.patch(
  "/organization",
  validateBody(updateOrganizationSchema),
  asyncHandler(async (request, response) => {
    const organization = await workspaceService.updateOrganization(
      currentOrganizationId(request),
      request.organizationRole,
      request.body.name,
      request.body.retentionDays,
    );
    response.json({ data: { organization } });
  }),
);

workspaceRouter.delete(
  "/organization",
  asyncHandler(async (request, response) => {
    const confirmation = request.body as { confirmName?: unknown };
    if (typeof confirmation?.confirmName !== "string") {
      throw new HttpError(400, "Organization name confirmation is required", "VALIDATION_ERROR");
    }
    await workspaceService.deleteOrganization(
      currentOrganizationId(request),
      request.organizationRole,
      confirmation.confirmName,
    );
    response.status(204).send();
  }),
);

workspaceRouter.get("/dashboard", asyncHandler(async (request, response) => {
  const dashboard = await monitoringService.dashboard(currentOrganizationId(request));
  response.json({ data: dashboard });
}));

workspaceRouter.get(
  "/incidents",
  asyncHandler(async (request, response) => {
    const filters = incidentQuerySchema.parse(request.query);
    const result = await monitoringService.listIncidents(currentOrganizationId(request), filters);
    response.json({ data: result });
  }),
);

workspaceRouter.get(
  "/incidents/:incidentId",
  asyncHandler(async (request, response) => {
    const incident = await monitoringService.getIncident(
      currentOrganizationId(request),
      pathId(request, "incidentId"),
    );
    response.json({ data: { incident } });
  }),
);

workspaceRouter.patch(
  "/incidents/:incidentId",
  validateBody(updateIncidentSchema),
  asyncHandler(async (request, response) => {
    const incident = await monitoringService.updateIncident(
      currentOrganizationId(request),
      pathId(request, "incidentId"),
      request.body,
    );
    response.json({ data: { incident } });
  }),
);

workspaceRouter.get(
  "/logs",
  asyncHandler(async (request, response) => {
    const filters = logQuerySchema.parse(request.query);
    const result = await monitoringService.listLogs(currentOrganizationId(request), filters);
    response.json({ data: result });
  }),
);

workspaceRouter.get("/projects", asyncHandler(async (request, response) => {
  const projects = await monitoringService.listProjects(currentOrganizationId(request));
  response.json({ data: { projects } });
}));

workspaceRouter.post(
  "/projects",
  validateBody(createProjectSchema),
  asyncHandler(async (request, response) => {
    const project = await monitoringService.createProject(
      currentOrganizationId(request),
      request.organizationRole,
      request.body.name,
      request.body.description,
    );
    response.status(201).json({ data: { project } });
  }),
);

workspaceRouter.get(
  "/projects/:projectId",
  asyncHandler(async (request, response) => {
    const project = await monitoringService.getProject(
      currentOrganizationId(request),
      pathId(request, "projectId"),
    );
    response.json({ data: { project } });
  }),
);

workspaceRouter.delete(
  "/projects/:projectId",
  asyncHandler(async (request, response) => {
    const confirmation = request.body as { confirmName?: unknown };
    if (typeof confirmation?.confirmName !== "string") {
      throw new HttpError(400, "Project name confirmation is required", "VALIDATION_ERROR");
    }
    await monitoringService.deleteProject(
      currentOrganizationId(request),
      request.organizationRole,
      pathId(request, "projectId"),
      confirmation.confirmName,
    );
    response.status(204).send();
  }),
);

workspaceRouter.get(
  "/projects/:projectId/api-keys",
  asyncHandler(async (request, response) => {
    const keys = await monitoringService.listApiKeys(
      currentOrganizationId(request),
      pathId(request, "projectId"),
    );
    response.json({ data: { keys } });
  }),
);

workspaceRouter.post(
  "/projects/:projectId/api-keys",
  validateBody(createApiKeySchema),
  asyncHandler(async (request, response) => {
    const key = await monitoringService.createApiKey(
      currentOrganizationId(request),
      request.organizationRole,
      pathId(request, "projectId"),
      request.body.name,
    );
    response.status(201).json({ data: { key } });
  }),
);

workspaceRouter.delete(
  "/projects/:projectId/api-keys/:keyId",
  asyncHandler(async (request, response) => {
    await monitoringService.revokeApiKey(
      currentOrganizationId(request),
      request.organizationRole,
      pathId(request, "projectId"),
      pathId(request, "keyId"),
    );
    response.status(204).send();
  }),
);

workspaceRouter.get("/members", asyncHandler(async (request, response) => {
  const members = await workspaceService.listMembers(currentOrganizationId(request));
  response.json({ data: { members } });
}));

workspaceRouter.post(
  "/members",
  validateBody(workspaceInviteMemberSchema),
  asyncHandler(async (request, response) => {
    const member = await workspaceService.inviteMember(
      currentOrganizationId(request),
      request.organizationRole,
      request.body.email,
      request.body.role,
    );
    response.status(201).json({ data: { member } });
  }),
);

workspaceRouter.patch(
  "/members/:userId",
  validateBody(updateMemberSchema),
  asyncHandler(async (request, response) => {
    const member = await workspaceService.updateMember(
      currentOrganizationId(request),
      request.organizationRole,
      pathId(request, "userId"),
      request.body.role,
    );
    response.json({ data: { member } });
  }),
);

workspaceRouter.delete(
  "/members/:userId",
  asyncHandler(async (request, response) => {
    await workspaceService.removeMember(
      currentOrganizationId(request),
      request.organizationRole,
      currentUserId(request),
      pathId(request, "userId"),
    );
    response.status(204).send();
  }),
);

workspaceRouter.get("/notifications", asyncHandler(async (request, response) => {
  const notifications = await monitoringService.listNotifications(
    currentOrganizationId(request),
    currentUserId(request),
  );
  response.json({ data: { notifications } });
}));

workspaceRouter.patch(
  "/notifications/read",
  asyncHandler(async (request, response) => {
    const body = request.body as { notificationId?: unknown };
    if (body?.notificationId !== undefined && typeof body.notificationId !== "string") {
      throw new HttpError(400, "Notification ID must be a string", "VALIDATION_ERROR");
    }
    await monitoringService.markNotificationRead(
      currentOrganizationId(request),
      currentUserId(request),
      body.notificationId,
    );
    response.status(204).send();
  }),
);

workspaceRouter.patch(
  "/notification-settings",
  validateBody(workspaceNotificationSettingsSchema),
  asyncHandler(async (request, response) => {
    const notificationSettings = await workspaceService.updateNotificationSettings(
      currentOrganizationId(request),
      request.organizationRole,
      request.body,
    );
    response.json({ data: { notificationSettings } });
  }),
);

export const ingestRouter = Router();
ingestRouter.post(
  "/events",
  validateBody(ingestEventSchema),
  asyncHandler(async (request, response) => {
    const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
    const result = await monitoringService.ingestEvent(token, request.body);
    response.status(202).json({ data: result });
  }),
);
