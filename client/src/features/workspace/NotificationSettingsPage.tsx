import { BellRing, Mail, MessageSquare, Radio, Save, Webhook } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { monitoringApi } from "../monitoring/api.js";
import type { NotificationSettings } from "../monitoring/types.js";
import { useWorkspaceQuery } from "../monitoring/hooks/useWorkspaceQuery.js";
import { getErrorMessage } from "../../shared/lib/format.js";
import { ErrorState, LoadingState } from "../../shared/components/Feedback.js";
import { FormError } from "../../shared/components/FormError.js";
import { PageHeader } from "../../shared/components/PageHeader.js";

const channels: Array<{ key: keyof NotificationSettings; title: string; description: string; icon: typeof BellRing }> = [
  { key: "inApp", title: "In-app alerts", description: "Deliver incident alerts to the Erratum notification center.", icon: BellRing },
  { key: "email", title: "Email notifications", description: "Preference is stored; outbound email delivery requires an email provider.", icon: Mail },
  { key: "slack", title: "Slack integration", description: "Preference is stored; Slack delivery requires an integration connection.", icon: MessageSquare },
  { key: "webhook", title: "Webhook dispatcher", description: "Preference is stored; webhook delivery requires a secured endpoint and signing secret.", icon: Webhook },
];

export function NotificationSettingsPage() {
  const queryClient = useQueryClient();
  const query = useWorkspaceQuery("current", monitoringApi.workspace);
  const [settings, setSettings] = useState<NotificationSettings>({
    inApp: true, email: true, slack: false, webhook: false,
  });
  const save = useMutation({
    mutationFn: () => monitoringApi.updateNotificationSettings(settings),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workspace"] }),
  });

  useEffect(() => {
    if (query.data?.organization.notificationSettings) {
      setSettings(query.data.organization.notificationSettings);
    }
  }, [query.data?.organization.notificationSettings]);

  if (query.isPending) return <LoadingState label="Loading notification settings…" />;
  if (query.isError || !query.data) return <ErrorState message={query.error ? getErrorMessage(query.error) : "Workspace settings are unavailable."} onRetry={() => void query.refetch()} />;
  const canManage = query.data.role === "admin";
  const original = query.data.organization.notificationSettings;
  const dirty = Object.keys(settings).some((key) => settings[key as keyof NotificationSettings] !== original[key as keyof NotificationSettings]);

  return (
    <>
      <PageHeader title="Notification settings" description="Configure incident delivery channels for this organization." actions={<button className="button button--primary" disabled={!canManage || !dirty || save.isPending} onClick={() => save.mutate()}><Save size={14} />{save.isPending ? "Saving…" : "Save changes"}</button>} />
      <section className="panel settings-panel">
        <div className="panel__heading"><div><h2><Radio size={16} /> Dispatch channels</h2><p>Organization-wide delivery preferences. Each member can manage in-app read status.</p></div><span className="table-caption">4 CHANNELS</span></div>
        <div className="channel-grid">{channels.map(({ key, title, description, icon: Icon }) => <article className="channel-card" key={key}>
          <div className="channel-card__heading"><span className="channel-icon"><Icon size={16} /></span><div><h3>{title}</h3><span className={`channel-state${settings[key] ? " channel-state--active" : ""}`}>{settings[key] ? "ACTIVE" : "DISABLED"}</span></div><label className="switch"><input type="checkbox" checked={settings[key]} disabled={!canManage} aria-label={`Enable ${title}`} onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.checked }))} /><span /></label></div>
          <p>{description}</p>
        </article>)}</div>
        {!canManage && <p className="help-note">Only organization admins can modify delivery settings.</p>}
        <FormError error={save.error} />
        {save.isSuccess && <p className="success-message panel__pad" role="status">Notification settings saved.</p>}
      </section>
      <section className="panel"><div className="panel__heading"><div><h2>Incident routing rules</h2><p>Rules are evaluated for every newly detected incident.</p></div><span className="coming-soon">ROUTING RULES · COMING SOON</span></div><div className="panel-empty">Channel preferences are saved. Per-severity and per-project routing rules are not configured.</div></section>
    </>
  );
}
