import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "./store/auth-store";
import { authKeys } from "./auth-keys";
import { getMe } from "./api/auth-api";

export const useCurrentUser = () => {
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: authKeys.me(),
    queryFn: async () => {
      const user = await getMe();
      setUser(user);
      return user;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
};
