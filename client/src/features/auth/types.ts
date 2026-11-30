export interface OrganizationMembership {
  id: string;
  name: string;
  slug: string;
  role: "admin" | "developer";
  createdAt: string;
  retentionDays: number;
  notificationSettings: {
    inApp: boolean;
    email: boolean;
    slack: boolean;
    webhook: boolean;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  organizations?: OrganizationMembership[];
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export interface AuthResponse {
  data: { user: AuthUser };
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
