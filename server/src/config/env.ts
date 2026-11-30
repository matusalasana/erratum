import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  AUTH_JWT_SECRET: z.string().min(32),
  AUTH_JWT_ISSUER: z.string().default("erratum"),
  AUTH_JWT_AUDIENCE: z.string().default("erratum-client"),
  AUTH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  AUTH_COOKIE_NAME: z.string().default("erratum_access"),
});

export const env = envSchema.parse(process.env);
export const isProduction = env.NODE_ENV === "production";
