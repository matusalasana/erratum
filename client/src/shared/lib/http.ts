import axios from "axios";

const commonOptions = {
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
};

export const http = axios.create({
  ...commonOptions,
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
});

export const authHttp = axios.create({
  ...commonOptions,
  baseURL: import.meta.env.VITE_AUTH_BASE_URL ?? "/api/auth",
});

http.interceptors.request.use((config) => {
  const organizationId = window.localStorage.getItem("erratum.organizationId");
  if (organizationId) config.headers.set("X-Organization-Id", organizationId);
  return config;
});
