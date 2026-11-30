import { Navigate } from "react-router-dom";
import { useCurrentUser } from "../auth/index.js";
import { LoadingState } from "../../shared/components/Feedback.js";

export function RequireOrganization({ children }: { children: React.ReactNode }) {
  const { data: user, isPending } = useCurrentUser();
  if (isPending) return <LoadingState label="Loading your workspace…" />;
  if (!user?.organizations?.length) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}
