import { create } from "zustand";
import type { User } from "../types/auth-types";

interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
  clearUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}));

// Selector cómodo para otros componentes
// const user = useAuthUser();
export const useAuthUser = () => useAuthStore((s) => s.user);
