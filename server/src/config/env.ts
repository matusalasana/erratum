import { env as cfEnv } from "cloudflare:workers";
import dotenv from "dotenv";

dotenv.config();

const getVar = (key: string, fallback: string | undefined) => {
  return cfEnv?.[key] ?? process.env?.[key] ?? fallback;
};

export const env = {
  get PORT() { return getVar("PORT", "3000"); },
  get NODE_ENV() { return getVar("NODE_ENV", "production"); },
  get DATABASE_URL() { return getVar("DATABASE_URL"); },
  get CLIENT_ORIGIN() { return getVar("CLIENT_ORIGIN", "https://erratum-et.vercel.app"); },
  get AUTH_JWT_SECRET() { return getVar("AUTH_JWT_SECRET"); },
  get AUTH_JWT_ISSUER() { return getVar("AUTH_JWT_ISSUER", "erratum"); },
  get AUTH_JWT_AUDIENCE() { return getVar("AUTH_JWT_AUDIENCE", "erratum-client"); },
  get AUTH_TOKEN_TTL_SECONDS() { return getVar("AUTH_TOKEN_TTL_SECONDS", "900"); },
  get AI_PROVIDER() { return getVar("AI_PROVIDER"); },
  get AI_REQUEST_TIMEOUT_MS() { return Number(getVar("AI_REQUEST_TIMEOUT_MS", 30000)); },
  get AUTH_COOKIE_NAME() { return getVar("AUTH_COOKIE_NAME", "erratum_access"); },
};

export const isProduction = env.NODE_ENV === "production";