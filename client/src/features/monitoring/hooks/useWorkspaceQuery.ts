import { useQuery } from "@tanstack/react-query";
import { monitoringApi } from "../api.js";
import { useWorkspace } from "../../../shared/context/workspace-context.js";

export function useWorkspaceQuery<T>(
  key: string,
  queryFn: () => Promise<T>,
  enabled = true,
) {
  const { organization } = useWorkspace();
  return useQuery({
    queryKey: ["workspace", organization?.id, key],
    queryFn,
    enabled: enabled && Boolean(organization),
  });
}

export function useWorkspaceData() {
  return useWorkspaceQuery("current", monitoringApi.workspace);
}
