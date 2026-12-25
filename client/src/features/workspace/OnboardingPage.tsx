import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, Copy, Globe2, Terminal } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { authKeys, useCurrentUser } from "../auth/index.js";
import { monitoringApi } from "../monitoring/api.js";
import { getErrorMessage } from "../../shared/lib/format.js";
import { setSelectedOrganizationId } from "../../shared/context/workspace-context.js";

const schema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(64, "Use 64 characters or fewer."),
});

export function OnboardingPage() {
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const create = useMutation({
    mutationFn: monitoringApi.createOrganization,
    onSuccess: async (organization) => {
      setSelectedOrganizationId(organization.id);
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
      navigate("/overview", { replace: true });
    },
  });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  });
  const slugPreview = form.watch("name")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "your-workspace";

  useEffect(() => {
    if ((user?.organizations?.length ?? 0) > 0) navigate("/overview", { replace: true });
  }, [navigate, user?.organizations?.length]);

  async function copyWorkspaceUrl() {
    await navigator.clipboard.writeText(`erratum.internal/${slugPreview}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1_500);
  }

  return (
    <main className="auth-page onboarding-page">
      <div className="auth-status-bar">
        <span><i className="status-dot status-dot--live" /> SESSION: {user?.id.slice(0, 12) ?? "INITIALIZING"}</span>
        <span>HOST: ERRATUM CLIENT <b>HTTPONLY SESSION</b></span>
      </div>
      <section className="auth-card-wrap">
        <div className="auth-brand"><span className="brand-mark"><Terminal size={17} /></span><span>ERRATUM</span></div>
        <p className="auth-tagline">terminal-based incident &amp; log intelligence</p>
        <div className="onboarding-steps">
          <div className="onboarding-steps__title"><span><i className="status-dot status-dot--live" /> STEP 1 OF 2: CREATE ORGANIZATION</span><span>Next: Create your first project</span></div>
          <div className="progress-track"><span /></div>
        </div>
        <section className="auth-window">
          <div className="auth-window__bar">
            <span className="window-lights"><i /><i /><i /></span>
            <span>org.init // onboard</span>
            <span>◈ admin_scope</span>
          </div>
          <div className="auth-window__body">
            <h1>Create your organization</h1>
            <p className="auth-intro">Organizations isolate projects, team members, and incident logs. You’ll be the Admin of this organization.</p>
            <form onSubmit={form.handleSubmit(({ name }) => create.mutate(name))}>
              <label className="field">
                <span>Organization name <em>required</em></span>
                <input autoFocus placeholder="Acme Corp" autoComplete="organization" {...form.register("name")} />
                {form.formState.errors.name && <small role="alert">{form.formState.errors.name.message}</small>}
              </label>
              <div className="workspace-url">
                <span>Workspace URL: <code>erratum.internal/{slugPreview}</code></span>
                <button className="icon-button" type="button" aria-label="Copy workspace URL" onClick={() => void copyWorkspaceUrl()}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <div className="onboarding-options">
                <div><span><Globe2 size={13} /> INGESTION SERVICE</span><strong>Erratum API</strong></div>
                <div><span>◉ RETENTION TIER</span><strong>30-day raw logs</strong></div>
              </div>
              {create.error && <p className="form-error" role="alert">{getErrorMessage(create.error)}</p>}
              <button className="button button--primary auth-submit" type="submit" disabled={create.isPending}>
                {create.isPending ? "Creating workspace…" : "Create organization"} <ArrowRight size={15} />
              </button>
            </form>
          </div>
          <div className="auth-window__foot"><span><i className="status-dot status-dot--healthy" /> AUTHENTICATED SESSION</span><span>RETENTION: 30 DAYS</span></div>
        </section>
        <p className="auth-footnote">Organization settings can be changed at any time by an admin.</p>
      </section>
      <footer className="auth-footer"><span>▣ ERRATUM // INCIDENT INTELLIGENCE</span><span>HTTP API&nbsp;&nbsp; v1.0.0</span></footer>
    </main>
  );
}
