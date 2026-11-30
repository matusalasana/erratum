import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useCurrentUser } from "../../features/auth/index.js";
import type { WorkspaceOrganization } from "../../features/monitoring/types.js";

interface WorkspaceContextValue {
  organizations: WorkspaceOrganization[];
  organization: WorkspaceOrganization | undefined;
  selectOrganization: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
const STORAGE_KEY = "erratum.organizationId";

function getStoredOrganizationId(): string | null {
  return window.localStorage.getItem(STORAGE_KEY);
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const organizations = user?.organizations ?? [];
  const [selectedId, setSelectedId] = useState(getStoredOrganizationId);

  const organization = useMemo(
    () => organizations.find((item) => item.id === selectedId) ?? organizations[0],
    [organizations, selectedId],
  );

  useEffect(() => {
    if (organization && organization.id !== selectedId) {
      window.localStorage.setItem(STORAGE_KEY, organization.id);
      setSelectedId(organization.id);
    }
    if (!organization && selectedId) {
      window.localStorage.removeItem(STORAGE_KEY);
      setSelectedId(null);
    }
  }, [organization, selectedId]);

  const selectOrganization = useCallback((id: string) => {
    window.localStorage.setItem(STORAGE_KEY, id);
    setSelectedId(id);
    void queryClient.invalidateQueries({ queryKey: ["workspace"] });
  }, [queryClient]);

  const value = useMemo(
    () => ({ organizations, organization, selectOrganization }),
    [organizations, organization, selectOrganization],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within a WorkspaceProvider");
  return context;
}

export function getSelectedOrganizationId(): string | null {
  return getStoredOrganizationId();
}

export function setSelectedOrganizationId(id: string): void {
  window.localStorage.setItem(STORAGE_KEY, id);
}
