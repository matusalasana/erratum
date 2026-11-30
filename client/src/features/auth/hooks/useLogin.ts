import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api.js";
import type { LoginPayload } from "../types.js";
import { authKeys } from "./useCurrentUser.js";

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me(), user);
    },
  });
}
