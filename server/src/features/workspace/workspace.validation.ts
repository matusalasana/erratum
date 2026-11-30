import { z } from "zod";

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(64),
});

export const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(64),
  retentionDays: z.number().int().min(1).max(365),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  role: z.enum(["admin", "developer"]),
});

export const updateMemberSchema = z.object({
  role: z.enum(["admin", "developer"]),
});

export const notificationSettingsSchema = z.object({
  inApp: z.boolean(),
  email: z.boolean(),
  slack: z.boolean(),
  webhook: z.boolean(),
});
