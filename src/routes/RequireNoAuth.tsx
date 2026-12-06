// RequireNoAuth = guardia de invitado: las páginas públicas de auth

import { Navigate, Outlet } from "react-router-dom";
import { PageLoader } from "../components/ui/PageLoader";
import { useCurrentUser } from "../features/auth/queries";

// no se muestran cuando ya hay sesión: van a /home.
export const RequireNoAuth = () => {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) return <PageLoader title="Cargando..." />;
  if (user) return <Navigate to="/boards" replace />;

  return <Outlet />;
};
