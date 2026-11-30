import { Download, Filter, Search, Settings2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import type { IncidentFilters } from "../types.js";
import { formatNumber, formatTimeAgo, getErrorMessage } from "../../../shared/lib/format.js";
import { EmptyState, ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { FormError } from "../../../shared/components/FormError.js";
import { PageHeader } from "../../../shared/components/PageHeader.js";
import { SeverityBadge, StatusBadge } from "../../../shared/components/Badges.js";

export function IncidentsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [status, setStatus] = useState<IncidentFilters["status"] | "">("");
  const [severity, setSeverity] = useState<IncidentFilters["severity"] | "">("");
  const [projectId, setProjectId] = useState("");
  const queryClient = useQueryClient();
  const projectsQuery = useWorkspaceQuery("projects", monitoringApi.projects);
  const filters = useMemo(() => ({
    search: search.trim() || undefined,
    status: status || undefined,
    severity: severity || undefined,
    projectId: projectId || undefined,
  }), [search, status, severity, projectId]);
  const queryKey = JSON.stringify(filters);
  const query = useWorkspaceQuery(`incidents-${queryKey}`, () => monitoringApi.incidents(filters));
  const update = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: "acknowledged" | "resolved" }) =>
      monitoringApi.updateIncident(id, { status: nextStatus }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workspace"] }),
  });
  const bulkResolve = useMutation({
    mutationFn: () => Promise.all(selected.map((id) => monitoringApi.updateIncident(id, { status: "resolved" }))),
    onSuccess: () => {
      setSelected([]);
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (search.trim()) next.set("search", search.trim());
      else next.delete("search");
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, params, setParams]);

  function exportCsv() {
    const rows = query.data?.incidents ?? [];
    const columns = ["title", "severity", "status", "projectName", "eventCount", "lastSeenAt"];
    const csv = [
      columns.join(","),
      ...rows.map((row) => columns.map((key) => `"${String(row[key as keyof typeof row] ?? "").replaceAll('"', '""')}"`).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "erratum-incidents.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const incidents = query.data?.incidents ?? [];
  const allSelected = incidents.length > 0 && incidents.every((incident) => selected.includes(incident.id));

  return (
    <>
      <PageHeader
        title="Incidents"
        description="Grouped errors, uncaught exceptions, and telemetry thresholds across your services."
        actions={<>
          <button className="button button--secondary" type="button" onClick={exportCsv} disabled={incidents.length === 0}><Download size={14} /> Export CSV</button>
          <Link className="button button--primary" to="/settings/notifications"><Settings2 size={14} /> Configure alerts</Link>
        </>}
      />
      <section className="filter-panel">
        <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter incidents by message, source, or fingerprint…" aria-label="Search incidents" />{search && <button className="icon-button" aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button>}</label>
        <span className="filter-divider" />
        <select aria-label="Filter by severity" value={severity} onChange={(event) => setSeverity(event.target.value as IncidentFilters["severity"])}>
          <option value="">All severity</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value as IncidentFilters["status"])}>
          <option value="">All status</option><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="resolved">Resolved</option><option value="ignored">Ignored</option>
        </select>
        <select aria-label="Filter by project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">All projects</option>{(projectsQuery.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <Filter size={15} className="muted filter-icon" aria-hidden="true" />
      </section>
      {selected.length > 0 && <div className="selection-bar"><span>{selected.length} selected</span><button className="button button--secondary button--small" disabled={bulkResolve.isPending} onClick={() => bulkResolve.mutate()}>Resolve selected</button><button className="button button--ghost button--small" onClick={() => setSelected([])}>Clear</button></div>}
      <FormError error={update.error ?? bulkResolve.error} />
      {query.isPending ? <LoadingState label="Loading incidents…" /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : incidents.length === 0 ? (
        <EmptyState title="No incidents match these filters" description="Try a different query, or submit telemetry from one of your projects." />
      ) : (
        <section className="panel table-panel">
          <div className="panel__heading"><div><h2>All incidents <span className="count-chip">{formatNumber(query.data?.total ?? 0)}</span></h2><p>Newest activity first · grouped by error signature</p></div><span className="table-caption"><i className="status-dot status-dot--live" /> LIVE</span></div>
          <div className="table-scroll"><table className="data-table">
            <thead><tr>
              <th className="check-col"><input type="checkbox" aria-label="Select all incidents" checked={allSelected} onChange={(event) => setSelected(event.target.checked ? incidents.map((incident) => incident.id) : [])} /></th>
              <th>SEVERITY</th><th>INCIDENT SIGNATURE / SOURCE</th><th>PROJECT</th><th>STATUS</th><th>ASSIGNEE</th><th className="align-right">EVENTS</th><th>LAST SEEN</th><th>ACTION</th>
            </tr></thead>
            <tbody>{incidents.map((incident) => <tr key={incident.id}>
              <td className="check-col"><input type="checkbox" aria-label={`Select ${incident.title}`} checked={selected.includes(incident.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, incident.id] : current.filter((id) => id !== incident.id))} /></td>
              <td><SeverityBadge severity={incident.severity} /></td>
              <td className="incident-title-cell"><Link className="table-link" to={`/incidents/${incident.id}`}>{incident.title}</Link><small className="mono muted">{incident.source || "No source location"}</small></td>
              <td>{incident.projectName}</td><td><StatusBadge status={incident.status} /></td>
              <td>{incident.assigneeName ?? <span className="muted">Unassigned</span>}</td>
              <td className="align-right mono">{formatNumber(incident.eventCount)}</td><td className="mono muted">{formatTimeAgo(incident.lastSeenAt)}</td>
              <td>{incident.status === "resolved" ? <span className="muted">—</span> : <button className="button button--ghost button--small" disabled={update.isPending} onClick={() => update.mutate({ id: incident.id, nextStatus: incident.status === "acknowledged" ? "resolved" : "acknowledged" })}>{incident.status === "acknowledged" ? "Resolve" : "Acknowledge"}</button>}</td>
            </tr>)}</tbody>
          </table></div>
          <div className="table-footer"><span>Showing {incidents.length} of {formatNumber(query.data?.total ?? 0)} incidents</span><span>Maximum 100 results · refine filters to narrow</span></div>
        </section>
      )}
    </>
  );
}
