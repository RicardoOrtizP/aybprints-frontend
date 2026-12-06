import { Navigate, Outlet } from "react-router-dom";
import { useCurrentUser } from "../features/auth/queries";
import { PageLoader } from "../components/ui/PageLoader";

export const RequireAuth = () => {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading)
    return (
      <PageLoader
        title="Cargando sesión..."
        description="Estamos preparando tu taller"
      />
    );
  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
};
