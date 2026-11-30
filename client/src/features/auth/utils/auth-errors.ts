import axios from "axios";
import type { ApiErrorBody } from "../types.js";

export function getAuthErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data.error?.message ?? "Unable to complete authentication.";
  }
  return "An unexpected error occurred.";
}
