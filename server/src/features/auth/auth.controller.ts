import type { Request, Response } from "express";
import { env, isProduction } from "../../config/env.js";
import { HttpError } from "../../shared/http-error.js";
import { authService } from "./auth.service.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax" as const,
  path: "/",
  maxAge: Number(env.AUTH_TOKEN_TTL_SECONDS) * 1000,
};

function setAuthCookie(response: Response, token: string): void {
  response.cookie(env.AUTH_COOKIE_NAME, token, cookieOptions);
}

function clearAuthCookie(response: Response): void {
  response.clearCookie(env.AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });
}

function currentUserId(request: Request): string {
  if (!request.authUserId) {
    throw new HttpError(401, "Authentication required", "UNAUTHENTICATED");
  }
  return request.authUserId;
}

export const authController = {
  async register(request: Request, response: Response): Promise<void> {
    const result = await authService.register(request.body as RegisterInput);
    setAuthCookie(response, result.accessToken);
    response.status(201).json({ data: { user: result.user } });
  },

  async login(request: Request, response: Response): Promise<void> {
    const result = await authService.login(request.body as LoginInput);
    setAuthCookie(response, result.accessToken);
    response.status(200).json({ data: { user: result.user } });
  },

  async me(request: Request, response: Response): Promise<void> {
    const user = await authService.getCurrentUser(currentUserId(request));
    response.status(200).json({ data: { user } });
  },

  async logout(_request: Request, response: Response): Promise<void> {
    clearAuthCookie(response);
    response.status(204).send();
  },

  async updateAccount(request: Request, response: Response): Promise<void> {
    const user = await authService.updateName(currentUserId(request), request.body.name);
    response.status(200).json({ data: { user } });
  },

  async changePassword(request: Request, response: Response): Promise<void> {
    await authService.changePassword(
      currentUserId(request),
      request.body.currentPassword,
      request.body.newPassword,
    );
    clearAuthCookie(response);
    response.status(204).send();
  },
};
