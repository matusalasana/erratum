declare global {
  namespace Express {
    interface Request {
      authUserId?: string;
      organizationId?: string;
      organizationRole?: "admin" | "developer";
    }
  }
}

export {};
