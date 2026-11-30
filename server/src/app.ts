import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { ZodError } from "zod";
import { env, isProduction } from "./config/env.js";
import { authRouter } from "./features/auth/index.js";
import { ingestRouter, workspaceRouter } from "./features/workspace/workspace.routes.js";
import { HttpError } from "./shared/http-error.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: isProduction ? undefined : false }));
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Organization-Id"],
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use((request, _response, next) => {
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
  const origin = request.get("origin");
  if (isMutation && origin && origin !== env.CLIENT_ORIGIN) {
    next(new HttpError(403, "Cross-origin request rejected", "INVALID_ORIGIN"));
    return;
  }
  next();
});

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many authentication attempts. Try again later.",
    },
  },
});

app.use("/api/auth/login", authRateLimit);
app.use("/api/auth/register", authRateLimit);
app.use("/api/auth", authRouter);
app.use("/api/v1/ingest", ingestRouter);
app.use("/api/v1", workspaceRouter);

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: error.issues.map((issue) => issue.message).join("; "),
      },
    });
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }
  if (
    error instanceof SyntaxError &&
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 400
  ) {
    response.status(400).json({
      error: { code: "INVALID_JSON", message: "Request body must be valid JSON" },
    });
    return;
  }
  console.error("Unhandled request error", error);
  response.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
  });
});
