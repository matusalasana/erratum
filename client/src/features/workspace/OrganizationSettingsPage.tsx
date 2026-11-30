import { AlertTriangle, Building2, Save, ShieldCheck, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authKeys } from "../auth/index.js";
import { monitoringApi } from "../monitoring/api.js";
import type { WorkspaceData } from "../monitoring/types.js";
import { useWorkspaceQuery } from "../monitoring/hooks/useWorkspaceQuery.js";
import { useWorkspace } from "../../shared/context/workspace-context.js";
import { getErrorMessage } from "../../shared/lib/format.js";
import { ErrorState, LoadingState } from "../../shared/components/Feedback.js";
import { FormError } from "../../shared/components/FormError.js";
import { Modal } from "../../shared/components/Modal.js";
import { PageHeader } from "../../shared/components/PageHeader.js";

export function OrganizationSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { organization } = useWorkspace();
  const query = useWorkspaceQuery("current", monitoringApi.workspace);
  const [name, setName] = useState("");
  const [retentionDays, setRetentionDays] = useState(30);
  const [confirmName, setConfirmName] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const save = useMutation({
    mutationFn: () => monitoringApi.updateOrganization(name, retentionDays),
    onSuccess: async (updated) => {
      queryClient.setQueryData<WorkspaceData>(["workspace", organization?.id, "current"], (current) =>
        current ? { ...current, organization: { ...current.organization, ...updated } } : current,
      );
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
    },
  });
  const remove = useMutation({
    mutationFn: () => monitoringApi.deleteOrganization(confirmName),
    onSuccess: async () => {
      window.localStorage.removeItem("erratum.organizationId");
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
      navigate("/onboarding", { replace: true });
    },
  });

  useEffect(() => {
    if (query.data) {
      setName(query.data.organization.name);
      setRetentionDays(query.data.organization.retentionDays);
    }
  }, [query.data]);

  if (query.isPending) return <LoadingState label="Loading organization settings…" />;
  if (query.isError || !query.data) return <ErrorState message={query.error ? getErrorMessage(query.error) : "Organization not found."} onRetry={() => void query.refetch()} />;
  const current = query.data.organization;
  const canManage = query.data.role === "admin";
  const hasChanges = name.trim() !== current.name || retentionDays !== current.retentionDays;

  return (
    <>
      <PageHeader title="Organization settings" description="Manage workspace identity, retention, and lifecycle." />
      <div className="settings-grid">
        <section className="panel settings-panel">
          <div className="panel__heading"><div><h2><Building2 size={16} /> General settings</h2><p>Organization identity and data retention</p></div><span className="role-badge role-badge--admin">ADMIN ONLY</span></div>
          <form className="settings-form" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
            <label className="field"><span>Organization name</span><input value={name} onChange={(event) => setName(event.target.value)} disabled={!canManage} required minLength={2} maxLength={64} /></label>
            <label className="field"><span>Workspace URL <small>IMMUTABLE</small></span><div className="slug-field"><code>erratum.internal/</code><input value={current.slug} readOnly aria-label="Workspace URL slug" /></div></label>
            <label className="field"><span>Raw log retention</span><select value={retentionDays} onChange={(event) => setRetentionDays(Number(event.target.value))} disabled={!canManage}><option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={180}>180 days</option><option value={365}>365 days</option></select></label>
            <div className="plan-card"><div><ShieldCheck size={15} /><strong>Current plan / Ingestion tier</strong></div><span>Standard · {retentionDays}-day raw log retention</span><small>Workspace data and audit history are stored in your PostgreSQL database.</small></div>
            <FormError error={save.error} />
            {save.isSuccess && <p className="success-message" role="status">Organization settings saved.</p>}
            <div className="settings-actions"><span className="muted">Created {new Date(current.createdAt).toLocaleDateString()}</span>{canManage && <button className="button button--primary" disabled={!hasChanges || save.isPending}><Save size={14} />{save.isPending ? "Saving…" : "Save changes"}</button>}</div>
          </form>
        </section>
        <section className="danger-zone">
          <div className="danger-zone__title"><AlertTriangle size={17} /> DANGER ZONE <span>ADMIN ONLY</span></div>
          <h2>Delete organization</h2>
          <p>Permanently delete <strong>{current.name}</strong> and all associated projects, API keys, incidents, and telemetry events. This action cannot be undone.</p>
          <button className="button button--danger" disabled={!canManage} onClick={() => setShowDelete(true)}><Trash2 size={14} /> Delete organization…</button>
        </section>
      </div>
      {showDelete && <Modal title={`Delete organization '${current.name}'?`} eyebrow="IRREVERSIBLE ACTION" onClose={() => setShowDelete(false)}>
        <form className="modal__body" onSubmit={(event) => { event.preventDefault(); remove.mutate(); }}>
          <div className="critical-warning"><AlertTriangle size={17} /><div><strong>All workspace data will be permanently deleted.</strong><span>Projects, incidents, telemetry, and API keys will be removed.</span></div></div>
          <label className="field"><span>Type <code>{current.name}</code> to confirm</span><input autoFocus value={confirmName} onChange={(event) => setConfirmName(event.target.value)} autoComplete="off" /></label>
          <FormError error={remove.error} />
          <div className="modal__actions"><button type="button" className="button button--secondary" onClick={() => setShowDelete(false)}>Cancel</button><button className="button button--danger" disabled={remove.isPending || confirmName !== current.name}>{remove.isPending ? "Deleting…" : "Permanently delete"}</button></div>
        </form>
      </Modal>}
    </>
  );
}
