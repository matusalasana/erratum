import { Activity, ArrowUpRight, Clock3, Radio, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import { formatNumber, formatTimeAgo } from "../../../shared/lib/format.js";
import { ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { PageHeader } from "../../../shared/components/PageHeader.js";
import { SeverityBadge, StatusBadge } from "../../../shared/components/Badges.js";

function TrendChart({ values }: { values: Array<{ hour: string; value: number }> }) {
  const maxValue = Math.max(1, ...values.map((entry) => entry.value));
  const points = values.map((entry, index) => {
    const x = values.length < 2 ? 0 : (index / (values.length - 1)) * 100;
    const y = 96 - (entry.value / maxValue) * 84;
    return `${x},${y}`;
  }).join(" ");

  if (values.length === 0) {
    return <div className="chart-empty">Telemetry events appear here as your projects send data.</div>;
  }

  return (
    <div className="trend-chart">
      <div className="trend-chart__labels"><span>EVENTS / HOUR</span><span>LAST 24 HOURS · UTC</span></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Hourly telemetry event trend">
        <path className="chart-grid" d="M0 20H100M0 48H100M0 76H100" />
        <polyline points={points} className="chart-line" />
      </svg>
      <div className="trend-chart__axis"><span>{values[0]?.hour}</span><span>{values[Math.floor(values.length / 2)]?.hour}</span><span>{values.at(-1)?.hour}</span></div>
    </div>
  );
}

export function DashboardPage() {
  const query = useWorkspaceQuery("dashboard", monitoringApi.dashboard);
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState message="Dashboard data could not be loaded." onRetry={() => void query.refetch()} />;
  const dashboard = query.data;
  if (!dashboard) return null;

  return (
    <>
      <PageHeader
        title="Overview"
        description="A live view of incident health and telemetry across your services."
        actions={<span className="live-indicator"><i className="status-dot status-dot--healthy" /> INGESTION API</span>}
      />
      <section className="metric-grid" aria-label="Workspace metrics">
        <article className="metric-card"><div><span>OPEN INCIDENTS</span><Activity size={15} className="text-critical" /></div><strong>{formatNumber(dashboard.activeIncidents)}</strong><small className="text-critical">{dashboard.criticalIncidents} critical</small></article>
        <article className="metric-card"><div><span>EVENTS · 24H</span><Radio size={15} className="text-cyan" /></div><strong>{formatNumber(dashboard.eventsLast24Hours)}</strong><small>Across all projects</small></article>
        <article className="metric-card"><div><span>RESOLVED · 24H</span><TrendingDown size={15} className="text-green" /></div><strong>{formatNumber(dashboard.resolvedLast24Hours)}</strong><small>Resolved in the last day</small></article>
        <article className="metric-card"><div><span>PROJECTS</span><Clock3 size={15} /></div><strong>{formatNumber(dashboard.projectCount)}</strong><small>Actively monitored</small></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel trend-panel">
          <div className="panel__heading"><div><h2>Error trend</h2><p>Telemetry volume by hour</p></div><span className="time-chip">24H</span></div>
          <TrendChart values={dashboard.hourlyEvents} />
        </article>
        <article className="panel project-breakdown">
          <div className="panel__heading"><div><h2>Events per project</h2><p>Last 24 hours</p></div><Link to="/projects" className="text-link">View all <ArrowUpRight size={13} /></Link></div>
          {dashboard.projectBreakdown.length === 0 ? (
            <p className="panel-empty">Create a project to start receiving telemetry.</p>
          ) : dashboard.projectBreakdown.map((project, index) => {
            const max = Math.max(1, ...dashboard.projectBreakdown.map((item) => item.eventCount));
            return <div className="project-volume" key={project.projectId}><div><span>{project.projectName}</span><code>{formatNumber(project.eventCount)}</code></div><span className="volume-track"><i style={{ width: `${Math.max(3, (project.eventCount / max) * 100)}%`, opacity: 1 - index * 0.1 }} /></span></div>;
          })}
        </article>
      </section>
      <section className="panel">
        <div className="panel__heading"><div><h2>Active incidents</h2><p>Most recently seen errors across your workspace</p></div><Link className="text-link" to="/incidents">All incidents <ArrowUpRight size={13} /></Link></div>
        {dashboard.latestIncidents.length === 0 ? (
          <div className="panel-empty">No active incidents. Your services are looking good.</div>
        ) : (
          <div className="table-scroll"><table className="data-table">
            <thead><tr><th>SEVERITY</th><th>INCIDENT</th><th>PROJECT</th><th>STATUS</th><th className="align-right">EVENTS</th><th>LAST SEEN</th></tr></thead>
            <tbody>{dashboard.latestIncidents.map((incident) => <tr key={incident.id}>
              <td><SeverityBadge severity={incident.severity} /></td>
              <td><Link className="table-link" to={`/incidents/${incident.id}`}>{incident.title}</Link></td>
              <td>{incident.projectName}</td>
              <td><StatusBadge status={incident.status} /></td>
              <td className="align-right mono">{formatNumber(incident.eventCount)}</td>
              <td className="mono muted">{formatTimeAgo(incident.lastSeenAt)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
