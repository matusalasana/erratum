import { ArrowRight, FolderKanban, Plus } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { monitoringApi } from "../api.js";
import { useWorkspaceQuery } from "../hooks/useWorkspaceQuery.js";
import { useWorkspace } from "../../../shared/context/workspace-context.js";
import { formatDate, formatNumber, getErrorMessage } from "../../../shared/lib/format.js";
import { EmptyState, ErrorState, LoadingState } from "../../../shared/components/Feedback.js";
import { FormError } from "../../../shared/components/FormError.js";
import { Modal } from "../../../shared/components/Modal.js";
import { PageHeader } from "../../../shared/components/PageHeader.js";

export function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const queryClient = useQueryClient();
  const { organization } = useWorkspace();
  const query = useWorkspaceQuery("projects", monitoringApi.projects);
  const create = useMutation({
    mutationFn: () => monitoringApi.createProject(name, description),
    onSuccess: () => {
      setName("");
      setDescription("");
      setShowCreate(false);
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
  const projects = query.data ?? [];
  const canCreate = organization?.role === "admin";

  return (
    <>
      <PageHeader title="Projects" description="Manage the services sending incidents and telemetry to Erratum." actions={canCreate ? <button className="button button--primary" onClick={() => setShowCreate(true)}><Plus size={15} /> Create project</button> : undefined} />
      {query.isPending ? <LoadingState label="Loading projects…" /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : projects.length === 0 ? (
        <EmptyState title="No projects yet" description="Create a project to get an API key and start sending telemetry." action={canCreate ? <button className="button button--primary" onClick={() => setShowCreate(true)}><Plus size={14} /> Create project</button> : undefined} />
      ) : (
        <section className="project-grid">
          {projects.map((project) => <Link className="project-card" to={`/projects/${project.id}`} key={project.id}>
            <div className="project-card__top"><span className="project-icon"><FolderKanban size={18} /></span><ArrowRight size={16} className="muted" /></div>
            <h2>{project.name}</h2><code className="project-slug">{project.slug}</code>
            <p>{project.description || "No project description."}</p>
            <div className="project-card__stats"><div><span>OPEN INCIDENTS</span><strong>{formatNumber(project.openIncidents)}</strong></div><div><span>EVENTS · 24H</span><strong>{formatNumber(project.events24h)}</strong></div></div>
            <div className="project-card__footer"><span>Created {formatDate(project.createdAt).split(",")[0]}</span><span>View project <ArrowRight size={12} /></span></div>
          </Link>)}
        </section>
      )}
      {showCreate && <Modal title="Create project" eyebrow="NEW SERVICE" onClose={() => setShowCreate(false)}>
        <form className="modal__body" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
          <label className="field"><span>Project name <em>required</em></span><input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Payment API" required minLength={2} maxLength={80} /></label>
          <label className="field"><span>Description <em>optional</em></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Core checkout and payment services" rows={3} maxLength={500} /></label>
          <FormError error={create.error} />
          <div className="modal__actions"><button type="button" className="button button--secondary" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="button button--primary" disabled={create.isPending || name.trim().length < 2}>{create.isPending ? "Creating…" : "Create project"}</button></div>
        </form>
      </Modal>}
    </>
  );
}
