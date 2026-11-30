import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { HttpError } from "./http-error.js";

export function validateBody<T extends ZodType>(
  schema: T,
): (request: Request, _response: Response, next: NextFunction) => void {
  return (request, _response, next) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      next(
        new HttpError(
          400,
          parsed.error.issues.map((issue) => issue.message).join("; "),
          "VALIDATION_ERROR",
        ),
      );
      return;
    }
    request.body = parsed.data;
    next();
  };
}
