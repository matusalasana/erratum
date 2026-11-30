import { Circle } from "lucide-react";
import type { Incident } from "../../features/monitoring/types.js";

export function SeverityBadge({ severity }: { severity: Incident["severity"] }) {
  return <span className={`badge badge--${severity}`}>{severity}</span>;
}

export function StatusBadge({ status }: { status: Incident["status"] }) {
  return <span className={`status-badge status-badge--${status}`}><Circle size={7} fill="currentColor" />{status}</span>;
}

export function EnvironmentBadge({ environment }: { environment: string }) {
  const tone = environment === "production" ? "prod" : environment === "staging" ? "stage" : "dev";
  return <span className={`env-badge env-badge--${tone}`}><i />{environment}</span>;
}
