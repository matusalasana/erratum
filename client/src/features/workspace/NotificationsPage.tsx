import { Bell, CheckCheck, CircleCheck, ExternalLink } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { monitoringApi } from "../monitoring/api.js";
import { useWorkspaceQuery } from "../monitoring/hooks/useWorkspaceQuery.js";
import { formatTimeAgo, getErrorMessage } from "../../shared/lib/format.js";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/Feedback.js";
import { PageHeader } from "../../shared/components/PageHeader.js";
import { SeverityBadge } from "../../shared/components/Badges.js";

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const query = useWorkspaceQuery("notifications", monitoringApi.notifications);
  const markRead = useMutation({
    mutationFn: (id?: string) => monitoringApi.markNotificationsRead(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workspace"] }),
  });
  const notifications = query.data ?? [];
  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <>
      <PageHeader title="Notifications" description="Stay up to date with new incidents in your organization." actions={<>
        <Link className="button button--secondary" to="/settings/notifications"><Bell size={14} /> Notification settings</Link>
        <button className="button button--secondary" disabled={unread === 0 || markRead.isPending} onClick={() => markRead.mutate()}><CheckCheck size={14} /> Mark all read</button>
      </>} />
      {query.isPending ? <LoadingState label="Loading notifications…" /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : notifications.length === 0 ? <EmptyState title="You're all caught up" description="New incident alerts will appear here as telemetry arrives." /> : (
        <section className="panel notification-list">
          <div className="panel__heading"><div><h2>Recent activity <span className="count-chip">{unread} unread</span></h2><p>Most recent notifications for the current organization</p></div></div>
          {notifications.map((notification) => <article className={`notification-item${notification.readAt ? "" : " notification-item--unread"}`} key={notification.id}>
            <span className={`notification-icon${notification.severity ? ` notification-icon--${notification.severity}` : ""}`}><CircleCheck size={16} /></span>
            <div className="notification-item__content"><p>{notification.message}</p><time>{formatTimeAgo(notification.createdAt)}</time></div>
            {notification.severity && <SeverityBadge severity={notification.severity} />}
            {notification.incidentId && <Link className="icon-button" to={`/incidents/${notification.incidentId}`} aria-label="View incident"><ExternalLink size={15} /></Link>}
            {!notification.readAt && <button className="button button--ghost button--small" disabled={markRead.isPending} onClick={() => markRead.mutate(notification.id)}>Mark read</button>}
          </article>)}
        </section>
      )}
    </>
  );
}
