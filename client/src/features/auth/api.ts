import { authHttp } from "../../shared/lib/http.js";
import type { AuthResponse, AuthUser, LoginPayload, RegisterPayload } from "./types.js";

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthUser> {
    const response = await authHttp.post<AuthResponse>("/register", payload);
    return response.data.data.user;
  },

  async login(payload: LoginPayload): Promise<AuthUser> {
    const response = await authHttp.post<AuthResponse>("/login", payload);
    return response.data.data.user;
  },

  async me(): Promise<AuthUser> {
    const response = await authHttp.get<AuthResponse>("/me");
    return response.data.data.user;
  },

  async logout(): Promise<void> {
    await authHttp.post("/logout");
  },

  async updateAccount(name: string): Promise<AuthUser> {
    const response = await authHttp.patch<AuthResponse>("/account", { name });
    return response.data.data.user;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await authHttp.put("/password", { currentPassword, newPassword });
  },
};
