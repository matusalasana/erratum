import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Terminal } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useLogin } from "../hooks/useLogin.js";
import { useRegister } from "../hooks/useRegister.js";
import { getAuthErrorMessage } from "../utils/auth-errors.js";

function getAuthFormSchema(isRegister: boolean) {
  return z.object({
    name: z.string().optional(),
    email: z.string().trim().email().max(320),
    password: z.string().min(1).max(72),
  }).superRefine((values, context) => {
    if (!isRegister) return;
    if (!values.name || values.name.trim().length < 2) {
      context.addIssue({ code: "custom", path: ["name"], message: "Enter at least 2 characters." });
    }
    if (values.password.length < 12) {
      context.addIssue({ code: "custom", path: ["password"], message: "Use at least 12 characters." });
    }
  });
}

type AuthFormValues = z.infer<ReturnType<typeof getAuthFormSchema>>;

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const login = useLogin();
  const register = useRegister();
  const navigate = useNavigate();
  const location = useLocation();
  const isRegister = mode === "register";
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(getAuthFormSchema(isRegister)),
    defaultValues: { name: "", email: "", password: "" },
  });
  const error = login.error ?? register.error;
  const isPending = login.isPending || register.isPending;
  const inputError = isRegister ? register.error : login.error;
  const returnTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  function onSubmit(values: AuthFormValues) {
    if (isRegister) {
      register.mutate({
        name: values.name ?? "",
        email: values.email,
        password: values.password,
      }, {
        onSuccess: () => navigate("/onboarding", { replace: true }),
      });
      return;
    }

    login.mutate({ email: values.email, password: values.password }, {
      onSuccess: (user) => {
        const destination = returnTo && returnTo !== "/login" ? returnTo : user.organizations?.length ? "/overview" : "/onboarding";
        navigate(destination, { replace: true });
      },
    });
  }

  return (
    <main className="auth-page">
      <div className="auth-status-bar">
        <span><i className="status-dot status-dot--live" /> SESSION: {isRegister ? "NEW_USER" : "AUTH_REQUIRED"}</span>
        <span>HOST: ERRATUM CLIENT <b>HTTPONLY SESSION</b></span>
      </div>
      <section className="auth-card-wrap">
        <Link className="auth-brand" to="/login" aria-label="Erratum sign in">
          <span className="brand-mark"><Terminal size={17} /></span>
          <span>ERRATUM</span>
        </Link>
        <p className="auth-tagline">terminal-based incident &amp; log intelligence</p>
        <div className="auth-window">
          <div className="auth-window__bar">
            <span className="window-lights"><i /><i /><i /></span>
            <span>auth.init // {isRegister ? "create_account" : "sign_in"}</span>
            <span>◈ secure_session</span>
          </div>
          <div className="auth-window__body">
            <span className="eyebrow">ERRATUM IDENTITY</span>
            <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
            <p className="auth-intro">
              {isRegister
                ? "Create a secure account to start monitoring your services."
                : "Sign in to your incident and telemetry workspace."}
            </p>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              {isRegister && (
                <label className="field">
                  <span>Display name <em>required</em></span>
                  <input autoComplete="name" placeholder="Alex Rivera" {...form.register("name")} />
                  {form.formState.errors.name && <small role="alert">{form.formState.errors.name.message}</small>}
                </label>
              )}
              <label className="field">
                <span>Work email <em>required</em></span>
                <input type="email" autoComplete="email" placeholder="you@company.com" {...form.register("email")} />
                {form.formState.errors.email && <small role="alert">{form.formState.errors.email.message}</small>}
              </label>
              <label className="field">
                <span>Password <em>{isRegister ? "12+ characters" : "required"}</em></span>
                <div className="password-field">
                  <input
                    type={passwordVisible ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    placeholder={isRegister ? "At least 12 characters" : "Enter your password"}
                    {...form.register("password")}
                  />
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={passwordVisible ? "Hide password" : "Show password"}
                    onClick={() => setPasswordVisible((visible) => !visible)}
                  >
                    {passwordVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {form.formState.errors.password && <small role="alert">{form.formState.errors.password.message}</small>}
              </label>
              {inputError && <p className="form-error" role="alert">{getAuthErrorMessage(error)}</p>}
              <button className="button button--primary auth-submit" type="submit" disabled={isPending}>
                {isPending ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
                <ArrowRight size={15} />
              </button>
            </form>
            <p className="auth-switch">
              {isRegister ? "Already have an account?" : "New to Erratum?"}{" "}
              <Link to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </div>
          <div className="auth-window__foot"><span><i className="status-dot status-dot--healthy" /> ENCRYPTED CONNECTION</span><span>SESSION TTL: 15m</span></div>
        </div>
        <p className="auth-footnote">Organization access is managed by your workspace administrator.</p>
      </section>
      <footer className="auth-footer"><span>▣ ERRATUM // INCIDENT INTELLIGENCE</span><span>HTTP API&nbsp;&nbsp; v1.0.0</span></footer>
    </main>
  );
}
