import { Button } from "@heroui/react";
import { Monster404 } from "../../../components/ui/Monster404";
import { useNavigate } from "react-router-dom";

export const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <Monster404 />
      <p className="text-6xl font-black tracking-tight dark:text-slate-200 text-zinc-800/90">
        404
      </p>
      <h2 className="text-2xl font-bold dark:text-slate-200 text-zinc-800/90">
        ¡Ups! Esta página se perdió
      </h2>
      <p className="max-w-md text-sm text-muted dark:text-slate-200 text-zinc-800/90">
        Parece que nuestro monstruito se comió esta página. No te preocupes, el
        resto del taller sigue intacto.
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
