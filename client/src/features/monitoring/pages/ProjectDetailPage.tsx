import { ArrowLeft, Copy, KeyRound, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import { useWorkspace } from "../../../shared/context/workspace-context.js";
import { formatDate, formatTimeAgo, getErrorMessage } from "../../../shared/lib/format.js";
import { ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { FormError } from "../../../shared/components/FormError.js";
import { Modal } from "../../../shared/components/Modal.js";
import { PageHeader } from "../../../shared/components/PageHeader.js";
import type { ProjectApiKey } from "../types.js";

export function ProjectDetailPage() {
  const { projectId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { organization } = useWorkspace();
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [newKey, setNewKey] = useState<ProjectApiKey | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const projectQuery = useWorkspaceQuery(`project-${projectId}`, () => monitoringApi.project(projectId), Boolean(projectId));
  const keysQuery = useWorkspaceQuery(`api-keys-${projectId}`, () => monitoringApi.apiKeys(projectId), Boolean(projectId));
  const createKey = useMutation({ mutationFn: () => monitoringApi.createApiKey(projectId, keyName) });
  const revokeKey = useMutation({
    mutationFn: (id: string) => monitoringApi.revokeApiKey(projectId, id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["workspace", organization?.id, `api-keys-${projectId}`] }),
  });
  const deleteProject = useMutation({
    mutationFn: () => monitoringApi.deleteProject(projectId, confirmName),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
      navigate("/projects", { replace: true });
    },
  });

  if (projectQuery.isPending) return <LoadingState label="Loading project…" />;
  if (projectQuery.isError || !projectQuery.data) return <ErrorState message={projectQuery.error ? getErrorMessage(projectQuery.error) : "Project not found."} onRetry={() => void projectQuery.refetch()} />;
  const project = projectQuery.data;
  const canManage = organization?.role === "admin";

  async function createApiKey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const key = await createKey.mutateAsync();
    setNewKey(key);
    setKeyName("");
    void queryClient.invalidateQueries({ queryKey: ["workspace"] });
  }

  async function copyKey(value: string) {
    await navigator.clipboard.writeText(value);
  }

  return (
    <>
      <div className="detail-back"><Link to="/projects"><ArrowLeft size={14} /> Projects</Link><span>/</span><code>{project.slug}</code></div>
      <PageHeader title={project.name} description={project.description || "Project telemetry and ingestion credentials."} actions={canManage ? <button className="button button--danger" onClick={() => setShowDelete(true)}><Trash2 size={14} /> Delete project</button> : undefined} />
      <section className="panel">
        <div className="panel__heading"><div><h2>Project API keys</h2><p>Keys are scoped to this project. A secret is shown only once when created.</p></div>{canManage && <button className="button button--primary" onClick={() => { setNewKey(null); createKey.reset(); setShowKeyDialog(true); }}><Plus size={14} /> Create API key</button>}</div>
        {keysQuery.isPending ? <LoadingState label="Loading API keys…" /> : keysQuery.isError ? <ErrorState message={getErrorMessage(keysQuery.error)} onRetry={() => void keysQuery.refetch()} /> : (keysQuery.data ?? []).length === 0 ? <div className="panel-empty">No API keys yet. Create one to start ingesting telemetry.</div> : (
          <div className="table-scroll"><table className="data-table">
            <thead><tr><th>LABEL</th><th>KEY PREFIX</th><th>CREATED</th><th>LAST USED</th><th>STATUS</th><th>ACTION</th></tr></thead>
            <tbody>{keysQuery.data?.map((key) => <tr key={key.id}>
              <td>{key.name}</td><td><code>{key.prefix}…</code></td><td className="mono muted">{formatDate(key.createdAt)}</td><td className="mono muted">{key.lastUsedAt ? formatTimeAgo(key.lastUsedAt) : "Never"}</td><td><span className={`key-state${key.revokedAt ? " key-state--revoked" : ""}`}>{key.revokedAt ? "REVOKED" : "ACTIVE"}</span></td>
              <td>{key.revokedAt ? <span className="muted">—</span> : canManage && <button className="button button--danger button--small" disabled={revokeKey.isPending} onClick={() => revokeKey.mutate(key.id)}>Revoke</button>}</td>
            </tr>)}</tbody>
          </table></div>
        )}
        {revokeKey.error && <div className="panel__pad"><FormError error={revokeKey.error} /></div>}
      </section>
      <section className="panel integration-panel">
        <div className="panel__heading"><div><h2>Send your first event</h2><p>Authenticate with a project API key and post JSON to the ingestion endpoint.</p></div><KeyRound size={17} className="text-cyan" /></div>
        <pre className="code-block"><code>{`curl -X POST http://localhost:3000/api/v1/ingest/events \\
  -H "Authorization: Bearer erm_live_your_project_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "projectId": "${project.id}",
    "environment": "production",
    "level": "error",
    "message": "PaymentIntent confirmation timed out",
    "source": "checkout/handler.ts:142",
    "payload": { "stack": "Error: request timed out" }
  }'`}</code></pre>
        <p className="help-note"><ShieldAlert size={14} /> Keep API keys on trusted servers. Never embed them in browser applications or commit them to source control.</p>
      </section>
      {showKeyDialog && <Modal title={newKey ? "Copy your API key" : "Create project API key"} eyebrow="PROJECT CREDENTIALS" onClose={() => { setShowKeyDialog(false); setNewKey(null); createKey.reset(); }}>
        {newKey ? <div className="modal__body"><p className="muted">This secret will not be shown again. Copy it now and store it securely.</p><div className="secret-key"><code>{newKey.token}</code><button className="button button--secondary button--small" onClick={() => void copyKey(newKey.token ?? "")}><Copy size={13} /> Copy</button></div><div className="modal__actions"><button className="button button--primary" onClick={() => { setShowKeyDialog(false); setNewKey(null); createKey.reset(); }}>Done</button></div></div> : <form className="modal__body" onSubmit={(event) => void createApiKey(event)}>
          <label className="field"><span>Key label <em>required</em></span><input autoFocus value={keyName} onChange={(event) => setKeyName(event.target.value)} placeholder="Production server" required minLength={2} maxLength={80} /></label>
          <FormError error={createKey.error} />
          <div className="modal__actions"><button type="button" className="button button--secondary" onClick={() => setShowKeyDialog(false)}>Cancel</button><button type="submit" className="button button--primary" disabled={createKey.isPending || keyName.trim().length < 2}>{createKey.isPending ? "Creating…" : "Create key"}</button></div>
        </form>}
      </Modal>}
      {showDelete && <Modal title={`Delete ${project.name}?`} eyebrow="DESTRUCTIVE ACTION" onClose={() => setShowDelete(false)}>
        <form className="modal__body" onSubmit={(event) => { event.preventDefault(); deleteProject.mutate(); }}>
          <p className="danger-copy">This permanently deletes the project's API keys, incidents, and telemetry history. This action cannot be undone.</p>
          <label className="field"><span>Type <code>{project.name}</code> to confirm</span><input value={confirmName} onChange={(event) => setConfirmName(event.target.value)} autoComplete="off" /></label>
          <FormError error={deleteProject.error} />
          <div className="modal__actions"><button type="button" className="button button--secondary" onClick={() => setShowDelete(false)}>Cancel</button><button className="button button--danger" disabled={deleteProject.isPending || confirmName !== project.name}>{deleteProject.isPending ? "Deleting…" : "Permanently delete"}</button></div>
        </form>
      </Modal>}
    </>
  );
}
