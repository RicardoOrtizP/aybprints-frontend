import { useNavigate } from "react-router-dom";
import { Button } from "@heroui/react";
import { ShieldAlert } from "lucide-react";

export const UnauthorizedPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <ShieldAlert size={48} className="text-amber-500" />
      <p className="text-6xl font-black tracking-tight dark:text-slate-200 text-zinc-700/90">
        403
      </p>
      <h2 className="text-2xl font-bold dark:text-slate-200/80 text-zinc-700/90">
        No tienes permiso para ver esta página
      </h2>
      <p className="max-w-md text-sm text-muted">
        Tu cuenta no tiene el rol necesario para entrar aquí. Si crees que
        deberías tener acceso, pídele a un administrador que revise tu rol.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="primary"
          size="lg"
          className="font-semibold"
          onPress={() => navigate("/boards")}
        >
          Volver al inicio
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="font-semibold"
          onPress={() => navigate(-1)}
        >
          Volver atrás
        </Button>
      </div>
    </div>
  );
};
