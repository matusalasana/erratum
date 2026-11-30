import { KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCurrentUser, useLogout } from "../auth/index.js";
import { authApi } from "../auth/api.js";
import { authKeys } from "../auth/hooks/useCurrentUser.js";
import { FormError } from "../../shared/components/FormError.js";
import { PageHeader } from "../../shared/components/PageHeader.js";

export function AccountSettingsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const [name, setName] = useState(user?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const saveProfile = useMutation({
    mutationFn: () => authApi.updateAccount(name),
    onSuccess: (updated) => queryClient.setQueryData(authKeys.me(), { ...user, ...updated }),
  });
  const logout = useLogout();
  const changePassword = useMutation({
    mutationFn: () => authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      queryClient.clear();
      navigate("/login", { replace: true });
    },
  });

  useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    if (newPassword.length < 12) {
      setPasswordError("Use at least 12 characters.");
      return;
    }
    changePassword.mutate();
  }

  return (
    <>
      <PageHeader title="Account settings" description="Manage your personal profile and authentication credentials." />
      <div className="settings-grid settings-grid--account">
        <section className="panel settings-panel">
          <div className="panel__heading"><div><h2><UserRound size={16} /> Profile configuration</h2><p>Your personal Erratum account</p></div></div>
          <form className="settings-form" onSubmit={(event) => { event.preventDefault(); saveProfile.mutate(); }}>
            <div className="profile-ident"><span className="avatar avatar--large">{user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{user?.email}</strong><small>Profile avatar uploads are not configured.</small></div></div>
            <label className="field"><span>Display name</span><input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required /></label>
            <label className="field"><span>Primary routing email</span><input value={user?.email ?? ""} readOnly /><small>Email address changes are disabled to protect the sign-in identity.</small></label>
            <FormError error={saveProfile.error} />
            {saveProfile.isSuccess && <p className="success-message" role="status">Profile updated.</p>}
            <div className="settings-actions"><span className="muted">Member of {user?.organizations?.length ?? 0} organization(s)</span><button className="button button--primary" disabled={!name.trim() || name.trim() === user?.name || saveProfile.isPending}><Save size={14} />{saveProfile.isPending ? "Saving…" : "Save profile"}</button></div>
          </form>
        </section>
        <section className="panel settings-panel">
          <div className="panel__heading"><div><h2><KeyRound size={16} /> Password &amp; security</h2><p>Change your account password</p></div><span className="secure-label"><ShieldCheck size={13} /> SECURE</span></div>
          <form className="settings-form" onSubmit={submitPassword}>
            <label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
            <label className="field"><span>New password <small>12+ CHARACTERS</small></span><input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={12} maxLength={72} required /></label>
            <label className="field"><span>Confirm new password</span><input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={12} maxLength={72} required /></label>
            {passwordError && <p className="form-error" role="alert">{passwordError}</p>}
            <FormError error={changePassword.error} />
            <div className="settings-actions"><span className="muted">You will be signed out on all devices.</span><button className="button button--primary" disabled={changePassword.isPending}><KeyRound size={14} />{changePassword.isPending ? "Updating…" : "Update password"}</button></div>
          </form>
        </section>
      </div>
      <section className="danger-zone danger-zone--account"><div><h2>Session lifecycle</h2><p>Sign out and clear your current browser session.</p></div><button className="button button--danger" disabled={logout.isPending} onClick={() => logout.mutate(undefined, { onSuccess: () => navigate("/login", { replace: true }) })}>{logout.isPending ? "Signing out…" : "Sign out"}</button></section>
    </>
  );
}
