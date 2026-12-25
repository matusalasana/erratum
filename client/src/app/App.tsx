import { createBrowserRouter, Navigate, RouterProvider, useRouteError } from "react-router-dom";
import { AppShell } from "./AppShell.js";
import { LandingPage } from "./LandingPage.js";
import { AuthForm } from "../features/auth/index.js";
import { RequireAuth } from "../features/auth/index.js";
import { RequireOrganization } from "../features/workspace/RequireOrganization.js";
import { OnboardingPage } from "../features/workspace/OnboardingPage.js";
import { AccountSettingsPage } from "../features/workspace/AccountSettingsPage.js";
import { MembersPage } from "../features/workspace/MembersPage.js";
import { NotificationSettingsPage } from "../features/workspace/NotificationSettingsPage.js";
import { NotificationsPage } from "../features/workspace/NotificationsPage.js";
import { OrganizationSettingsPage } from "../features/workspace/OrganizationSettingsPage.js";
import {
  DashboardPage,
  IncidentDetailPage,
  IncidentsPage,
  LogsPage,
  ProjectDetailPage,
  ProjectsPage,
} from "../features/monitoring/index.js";
import { WorkspaceProvider } from "../shared/context/workspace-context.js";

function RouteErrorPage() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : "The requested page could not be loaded.";
  return <main className="route-error"><span className="eyebrow">ERRATUM // ROUTE ERROR</span><h1>Something went wrong</h1><p>{message}</p><a className="button button--primary" href="/overview">Return to overview</a></main>;
}

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <AuthForm mode="login" /> },
  { path: "/register", element: <AuthForm mode="register" /> },
  { path: "/onboarding", element: <RequireAuth><OnboardingPage /></RequireAuth> },
  {
    path: "/",
    errorElement: <RouteErrorPage />,
    element: <RequireAuth><RequireOrganization><WorkspaceProvider><AppShell /></WorkspaceProvider></RequireOrganization></RequireAuth>,
    children: [
      { path: "overview", element: <DashboardPage /> },
      { path: "incidents", element: <IncidentsPage /> },
      { path: "incidents/:incidentId", element: <IncidentDetailPage /> },
      { path: "logs", element: <LogsPage /> },
      { path: "projects", element: <ProjectsPage /> },
      { path: "projects/:projectId", element: <ProjectDetailPage /> },
      { path: "notifications", element: <NotificationsPage /> },
      { path: "members", element: <MembersPage /> },
      { path: "settings/organization", element: <OrganizationSettingsPage /> },
      { path: "settings/account", element: <AccountSettingsPage /> },
      { path: "settings/notifications", element: <NotificationSettingsPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
