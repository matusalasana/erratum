import { MailPlus, MoreHorizontal, Shield, UserRound } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { monitoringApi } from "../monitoring/api.js";
import { useWorkspaceQuery } from "../monitoring/hooks/useWorkspaceQuery.js";
import type { WorkspaceMember } from "../monitoring/types.js";
import { useWorkspace } from "../../shared/context/workspace-context.js";
import { formatDate, getErrorMessage } from "../../shared/lib/format.js";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/Feedback.js";
import { FormError } from "../../shared/components/FormError.js";
import { Modal } from "../../shared/components/Modal.js";
import { PageHeader } from "../../shared/components/PageHeader.js";

export function MembersPage() {
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceMember["role"]>("developer");
  const [removing, setRemoving] = useState<WorkspaceMember | null>(null);
  const queryClient = useQueryClient();
  const { organization } = useWorkspace();
  const query = useWorkspaceQuery("members", monitoringApi.members);
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["workspace"] });
  const invite = useMutation({
    mutationFn: () => monitoringApi.inviteMember(email, role),
    onSuccess: () => { setShowInvite(false); setEmail(""); invalidate(); },
  });
  const updateRole = useMutation({
    mutationFn: ({ userId, nextRole }: { userId: string; nextRole: WorkspaceMember["role"] }) =>
      monitoringApi.updateMember(userId, nextRole),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (userId: string) => monitoringApi.removeMember(userId),
    onSuccess: () => { setRemoving(null); invalidate(); },
  });
  const members = query.data ?? [];
  const canManage = organization?.role === "admin";

  return (
    <>
      <PageHeader title="Members" description="Manage who can access your organization's projects and telemetry." actions={canManage ? <button className="button button--primary" onClick={() => setShowInvite(true)}><MailPlus size={14} /> Invite member</button> : undefined} />
      {query.isPending ? <LoadingState label="Loading team members…" /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} /> : members.length === 0 ? <EmptyState title="No team members" description="Invite teammates to help investigate incidents." /> : (
        <section className="panel table-panel">
          <div className="panel__heading"><div><h2>Organization members <span className="count-chip">{members.length}</span></h2><p>Access is limited to this organization</p></div><span className="table-caption"><Shield size={13} /> ROLE-BASED ACCESS</span></div>
          <div className="table-scroll"><table className="data-table">
            <thead><tr><th>MEMBER</th><th>EMAIL</th><th>ROLE</th><th>JOINED</th><th>ACTIONS</th></tr></thead>
            <tbody>{members.map((member) => <tr key={member.userId}>
              <td><span className="member-name"><span className="avatar avatar--small">{member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>{member.name}</span></td>
              <td className="mono muted">{member.email}</td>
              <td>{canManage ? <select aria-label={`Role for ${member.name}`} className="inline-select" value={member.role} disabled={updateRole.isPending} onChange={(event) => updateRole.mutate({ userId: member.userId, nextRole: event.target.value as WorkspaceMember["role"] })}><option value="admin">Admin</option><option value="developer">Developer</option></select> : <span className={`role-badge role-badge--${member.role}`}>{member.role}</span>}</td>
              <td className="mono muted">{formatDate(member.joinedAt)}</td>
              <td>{canManage ? <button className="icon-button" aria-label={`Remove ${member.name}`} title="Remove member" onClick={() => setRemoving(member)}><MoreHorizontal size={16} /></button> : <span className="muted">—</span>}</td>
            </tr>)}</tbody>
          </table></div>
          <div className="panel__pad"><p className="help-note"><UserRound size={14} /> Developers can triage incidents, query logs, and view project settings. Admins can manage organization members and credentials.</p></div>
          <FormError error={updateRole.error} />
        </section>
      )}
      {showInvite && <Modal title="Invite team member" eyebrow="ORGANIZATION ACCESS" onClose={() => setShowInvite(false)}>
        <form className="modal__body" onSubmit={(event) => { event.preventDefault(); invite.mutate(); }}>
          <p className="muted">The person must have an Erratum account before they can join this organization.</p>
          <label className="field"><span>Email address <em>required</em></span><input type="email" autoFocus autoComplete="email" placeholder="colleague@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} /></label>
          <label className="field"><span>Role assignment</span><select value={role} onChange={(event) => setRole(event.target.value as WorkspaceMember["role"])}><option value="developer">Developer — triage and inspect telemetry</option><option value="admin">Admin — manage the workspace</option></select></label>
          <FormError error={invite.error} />
          <div className="modal__actions"><button type="button" className="button button--secondary" onClick={() => setShowInvite(false)}>Cancel</button><button type="submit" className="button button--primary" disabled={invite.isPending || !email.includes("@")}>{invite.isPending ? "Adding…" : "Add member"}</button></div>
        </form>
      </Modal>}
      {removing && <Modal title={`Remove ${removing.name}?`} eyebrow="REVOKE ACCESS" onClose={() => setRemoving(null)}>
        <div className="modal__body"><p className="muted">They will immediately lose access to this organization's projects, incidents, and logs.</p><FormError error={remove.error} /><div className="modal__actions"><button className="button button--secondary" onClick={() => setRemoving(null)}>Cancel</button><button className="button button--danger" disabled={remove.isPending} onClick={() => remove.mutate(removing.userId)}>{remove.isPending ? "Removing…" : "Remove member"}</button></div></div>
      </Modal>}
    </>
  );
}
