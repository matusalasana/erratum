import axios from "axios";
import type { ApiErrorBody } from "../../features/auth/types.js";

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { notation: value > 999_999 ? "compact" : "standard" }).format(value);
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function formatTimeAgo(value: string | Date): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86_400)}d ago`;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data.error?.message ?? "The request could not be completed.";
  }
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}
