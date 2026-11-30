import { z } from "zod";

export const incidentQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.enum(["open", "acknowledged", "resolved", "ignored"]).optional(),
  severity: z.enum(["critical", "high", "medium", "low"]).optional(),
  projectId: z.string().uuid().optional(),
});

export const logQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  level: z.enum(["info", "warn", "error", "fatal"]).optional(),
  environment: z.enum(["production", "staging", "development"]).optional(),
  projectId: z.string().uuid().optional(),
});

export const updateIncidentSchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved", "ignored"]).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
});

export const createApiKeySchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const ingestEventSchema = z.object({
  projectId: z.string().uuid(),
  environment: z.enum(["production", "staging", "development"]),
  level: z.enum(["info", "warn", "error", "fatal"]),
  message: z.string().trim().min(1).max(2_000),
  source: z.string().trim().max(500).optional().default(""),
  timestamp: z.string().datetime({ offset: true }).optional(),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});

export type IncidentQuery = z.infer<typeof incidentQuerySchema>;
export type LogQuery = z.infer<typeof logQuerySchema>;
export type IngestEventInput = z.infer<typeof ingestEventSchema>;
