import { Navigate, Outlet } from "react-router-dom";
import { useAuthUser } from "../store/auth-store";

type Role = "ADMIN" | "DEV" | "USER";

// RequireRole = guardia por rol: solo los roles listados pasan; los
// demás van a /unauthorized. Va DENTRO de RequireAuth (ahí el usuario
// ya está cargado en el store).
export const RequireRole = ({ roles }: { roles: Role[] }) => {
  const user = useAuthUser();

  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role))
    return <Navigate to="/unauthorized" replace />;

  return <Outlet />;
};
