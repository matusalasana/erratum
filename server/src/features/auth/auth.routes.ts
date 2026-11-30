import { Router, type NextFunction, type Request, type Response } from "express";
import { asyncHandler } from "../../shared/async-handler.js";
import { HttpError } from "../../shared/http-error.js";
import { validateBody } from "../../shared/validate-body.js";
import { authController } from "./auth.controller.js";
import { authService } from "./auth.service.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateAccountSchema,
} from "./auth.validation.js";

export const authRouter = Router();

export function requireAuth(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const token = request.cookies?.[process.env.AUTH_COOKIE_NAME ?? "erratum_access"];
  if (typeof token !== "string" || token.length === 0) {
    next(new HttpError(401, "Authentication required", "UNAUTHENTICATED"));
    return;
  }
  try {
    request.authUserId = authService.verifyAccessToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

authRouter.post("/register", validateBody(registerSchema), asyncHandler(authController.register));
authRouter.post("/login", validateBody(loginSchema), asyncHandler(authController.login));
authRouter.post("/logout", asyncHandler(authController.logout));
authRouter.get("/me", requireAuth, asyncHandler(authController.me));
authRouter.patch(
  "/account",
  requireAuth,
  validateBody(updateAccountSchema),
  asyncHandler(authController.updateAccount),
);
authRouter.put(
  "/password",
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(authController.changePassword),
);
