import axios from "axios";

const commonOptions = {
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
};

const BASE_URL = import.meta.env.DEV 
  ? "http://localhost:8787/api/v1"
  : "/api/v1";

const AUTH_URL =  import.meta.env.DEV
  ? "http://localhost:8787/api/auth"
  : "/api/auth";

export const http = axios.create({
  ...commonOptions,
  baseURL: BASE_URL,
});

export const authHttp = axios.create({
  ...commonOptions,
  baseURL: AUTH_URL,
});

http.interceptors.request.use((config) => {
  const organizationId = window.localStorage.getItem("erratum.organizationId");
  if (organizationId) config.headers.set("X-Organization-Id", organizationId);
  return config;
});
