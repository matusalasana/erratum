import { ArrowLeft, Check, Clipboard, Clock3, GitMerge, UserRound } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import { useCurrentUser } from "../../auth/index.js";
import { formatDate, formatNumber, formatTimeAgo, getErrorMessage } from "../../../shared/lib/format.js";
import { ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { FormError } from "../../../shared/components/FormError.js";
import { EnvironmentBadge, SeverityBadge, StatusBadge } from "../../../shared/components/Badges.js";

export function IncidentDetailPage() {
  const { incidentId = "" } = useParams();
  const queryClient = useQueryClient();
  const user = useCurrentUser().data;
  const query = useWorkspaceQuery(`incident-${incidentId}`, () => monitoringApi.incident(incidentId), Boolean(incidentId));
  const update = useMutation({
    mutationFn: (updates: { status?: "open" | "acknowledged" | "resolved" | "ignored"; assigneeId?: string | null }) =>
      monitoringApi.updateIncident(incidentId, updates),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workspace"] }),
  });

  if (query.isPending) return <LoadingState label="Loading incident details…" />;
  if (query.isError || !query.data) return <ErrorState message={query.error ? getErrorMessage(query.error) : "Incident not found."} onRetry={() => void query.refetch()} />;
  const incident = query.data;
  const latest = incident.events[0];
  const payload = latest?.payload ?? {};
  const stack = typeof payload.stack === "string" ? payload.stack : null;

  async function copyTitle() {
    await navigator.clipboard.writeText(incident.title);
  }

  return (
    <>
      <div className="detail-back"><Link to="/incidents"><ArrowLeft size={14} /> Incidents</Link><span>/</span><code>{incident.id.slice(0, 8).toUpperCase()}</code></div>
      <section className="panel incident-summary">
        <div className="incident-summary__top">
          <div><div className="eyebrow">{incident.projectName} <span>·</span> TELEMETRY INCIDENT</div><h1>{incident.title}</h1><p>{incident.source || "Source location not provided"}</p></div>
          <button className="button button--secondary" onClick={() => void copyTitle()}><Clipboard size={14} /> Copy signature</button>
        </div>
        <div className="incident-summary__meta">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="meta-item"><UserRound size={14} />{incident.assigneeName ?? "Unassigned"}</span>
          <span className="meta-item"><Clock3 size={14} />First seen {formatTimeAgo(incident.firstSeenAt)}</span>
          <span className="meta-item">Last seen {formatTimeAgo(incident.lastSeenAt)}</span>
          <span className="meta-item mono">{formatNumber(incident.eventCount)} events</span>
          <div className="incident-actions">
            <button className="button button--secondary button--small" disabled={update.isPending} onClick={() => update.mutate({ assigneeId: incident.assigneeId ? null : user?.id ?? null })}>{incident.assigneeId ? "Unassign" : "Assign to me"}</button>
            {incident.status !== "resolved" && <button className="button button--resolve button--small" disabled={update.isPending} onClick={() => update.mutate({ status: "resolved" })}><Check size={13} /> Resolve</button>}
            <button className="button button--secondary button--small" title="Merge incidents is not available yet" disabled><GitMerge size={13} /> Merge</button>
          </div>
        </div>
        <FormError error={update.error} />
      </section>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <div className="panel__heading"><div><h2>Occurrence timeline</h2><p>Recent events attached to this signature</p></div><span className="count-chip">{incident.events.length} recent</span></div>
            {incident.events.length === 0 ? <p className="panel-empty">No event payload is available yet.</p> : <div className="occurrence-list">{incident.events.map((event) => <article className="occurrence" key={event.id}>
              <span className={`level-marker level-marker--${event.level}`} />
              <div><div className="occurrence__top"><strong>{event.message}</strong><time className="mono muted">{formatDate(event.occurredAt)}</time></div><div className="occurrence__meta"><EnvironmentBadge environment={event.environment} /><span>{event.source || "Unknown source"}</span><code>{event.id.slice(0, 8)}</code></div></div>
            </article>)}</div>}
          </section>
          <section className="panel">
            <div className="panel__heading"><div><h2>Stack trace</h2><p>Captured from the most recent event payload</p></div><span className="count-chip">{stack ? "AVAILABLE" : "NOT PROVIDED"}</span></div>
            {stack ? <pre className="code-block"><code>{stack}</code></pre> : <p className="panel-empty">No stack trace was included. Send a <code>payload.stack</code> value with your telemetry event to display it here.</p>}
          </section>
        </div>
        <aside className="detail-aside">
          <section className="panel"><div className="panel__heading"><div><h2>Incident details</h2><p>Grouped issue metadata</p></div></div>
            <dl className="details-list"><div><dt>Project</dt><dd>{incident.projectName}</dd></div><div><dt>Severity</dt><dd><SeverityBadge severity={incident.severity} /></dd></div><div><dt>Status</dt><dd><StatusBadge status={incident.status} /></dd></div><div><dt>First occurrence</dt><dd>{formatDate(incident.firstSeenAt)}</dd></div><div><dt>Last occurrence</dt><dd>{formatDate(incident.lastSeenAt)}</dd></div><div><dt>Total events</dt><dd className="mono">{formatNumber(incident.eventCount)}</dd></div><div><dt>Resolved at</dt><dd>{incident.resolvedAt ? formatDate(incident.resolvedAt) : "—"}</dd></div></dl>
          </section>
          <section className="panel"><div className="panel__heading"><div><h2>Latest payload</h2><p>Sanitized event context</p></div></div><pre className="code-block code-block--small"><code>{JSON.stringify(payload, null, 2)}</code></pre></section>
        </aside>
      </div>
    </>
  );
}
