import { ChevronRight, Filter, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import type { LogFilters, TelemetryEvent } from "../types.js";
import { formatDate, formatNumber, getErrorMessage } from "../../../shared/lib/format.js";
import { EmptyState, ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { PageHeader } from "../../../shared/components/PageHeader.js";
import { EnvironmentBadge } from "../../../shared/components/Badges.js";

const levels: TelemetryEvent["level"][] = ["info", "warn", "error", "fatal"];

export function LogsPage() {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<LogFilters["level"] | "">("");
  const [environment, setEnvironment] = useState<LogFilters["environment"] | "">("");
  const [projectId, setProjectId] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const projectsQuery = useWorkspaceQuery("projects", monitoringApi.projects);
  const filters = useMemo(() => ({
    search: search.trim() || undefined,
    level: level || undefined,
    environment: environment || undefined,
    projectId: projectId || undefined,
  }), [search, level, environment, projectId]);
  const query = useWorkspaceQuery(`logs-${JSON.stringify(filters)}`, () => monitoringApi.logs(filters));
  const logs = query.data?.logs ?? [];

  return (
    <>
      <PageHeader title="Logs explorer" description="Search and inspect raw telemetry events across every project." />
      <section className="filter-panel filter-panel--logs">
        <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search message or source…" aria-label="Search logs" /></label>
        <span className="filter-divider" />
        <select aria-label="Filter by log level" value={level} onChange={(event) => setLevel(event.target.value as LogFilters["level"] | "")}>
          <option value="">All levels</option>{levels.map((item) => <option value={item} key={item}>{item.toUpperCase()}</option>)}
        </select>
        <select aria-label="Filter by environment" value={environment} onChange={(event) => setEnvironment(event.target.value as LogFilters["environment"] | "")}>
          <option value="">All environments</option><option value="production">Production</option><option value="staging">Staging</option><option value="development">Development</option>
        </select>
        <select aria-label="Filter by project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">All projects</option>{(projectsQuery.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <Filter size={15} className="muted filter-icon" aria-hidden="true" />
      </section>
      {query.isPending ? <LoadingState label="Loading telemetry events…" /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : logs.length === 0 ? (
        <EmptyState title="No telemetry events found" description="Adjust the filters or send an event using a project API key." />
      ) : (
        <section className="panel table-panel">
          <div className="panel__heading"><div><h2>Event stream <span className="count-chip">{formatNumber(query.data?.total ?? 0)}</span></h2><p>Newest events first · up to 100 results</p></div><code className="table-caption">UTC</code></div>
          <div className="log-list">
            {logs.map((log) => <article className={`log-entry${expanded === log.id ? " log-entry--expanded" : ""}`} key={log.id}>
              <button className="log-entry__summary" aria-expanded={expanded === log.id} onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                <ChevronRight className="log-entry__chevron" size={14} />
                <time className="mono muted">{formatDate(log.occurredAt)}</time>
                <span className={`log-level log-level--${log.level}`}>{log.level.toUpperCase()}</span>
                <span className="log-entry__message">{log.message}</span>
                <span className="log-entry__project">{log.projectName}</span>
                <EnvironmentBadge environment={log.environment} />
              </button>
              {expanded === log.id && <div className="log-entry__details">
                <div><span>EVENT ID</span><code>{log.id}</code></div>
                <div><span>SOURCE</span><code>{log.source || "—"}</code></div>
                {log.incidentId && <div><span>INCIDENT</span><Link to={`/incidents/${log.incidentId}`}>{log.incidentId.slice(0, 8)} · View details</Link></div>}
                <div className="log-payload"><span>PAYLOAD</span><pre className="code-block code-block--small"><code>{JSON.stringify(log.payload, null, 2)}</code></pre></div>
              </div>}
            </article>)}
          </div>
          <div className="table-footer"><span>Showing {logs.length} of {formatNumber(query.data?.total ?? 0)} events</span><span>Newest first</span></div>
        </section>
      )}
    </>
  );
}
