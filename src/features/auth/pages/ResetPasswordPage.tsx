import { useNavigate, useSearchParams } from "react-router-dom";
import { useResetPassword } from "../mutations";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "../schemas/auth-schemas";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@heroui/react";
import { FormField } from "../../../components/ui/FormField";
import { getApiErrorMessage } from "../../../lib/api-error";
import { Loader } from "../../../components/ui/PageLoader";
import { AuthLayout } from "../../../components/layout/AuthLayout";

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";
  const resetMutation = useResetPassword();

  const { control, handleSubmit } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = (values: ResetPasswordFormValues) => {
    resetMutation.mutate({ token, password: values.password });
  };

  // El enlace no trae token: nada que enviar al backend.
  if (!token) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <XCircle size={48} className="text-red-600" />
          <h2 className="text-2xl font-bold">Enlace incompleto</h2>
          <p className="text-sm text-muted">
            Este enlace no trae el token de recuperación. Abre el enlace tal
            como llegó a tu correo o pide uno nuevo.
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full font-semibold"
            onPress={() => navigate("/forgot-password")}
          >
            Pedir otro enlace
          </Button>
        </div>
      </AuthLayout>
    );
  }

  // Éxito: la contraseña ya cambió. A iniciar sesión con la nueva.
  if (resetMutation.isSuccess && resetMutation.data) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <CheckCircle2 size={48} className="text-green-600" />
          <h2 className="text-2xl font-bold">Contraseña actualizada</h2>
          <p className="text-sm text-muted">{resetMutation.data.message}</p>
          <Button
            variant="primary"
            size="lg"
            className="w-full font-semibold"
            onPress={() => navigate("/login", { replace: true })}
          >
            Ir a iniciar sesión
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="relative flex flex-col gap-4 p-8">
        <div>
          <h2 className="text-2xl font-bold">Crea tu contraseña nueva</h2>
          <p className="mt-1 text-sm text-muted">
            Mínimo 8 caracteres, una mayúscula y un número.
          </p>
        </div>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            control={control}
            name="password"
            label="Contraseña nueva"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
          />
          <FormField
            control={control}
            name="confirmPassword"
            label="Confirmar contraseña"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
          />
          {resetMutation.isError ? (
            <p className="text-sm text-red-600">
              {getApiErrorMessage(resetMutation.error)}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isPending={resetMutation.isPending}
            className="w-full font-semibold"
          >
            {resetMutation.isPending
              ? "Guardando..."
              : "Guardar nueva contraseña"}
          </Button>
        </form>
        {resetMutation.isError ? (
          <Button
            variant="primary"
            size="lg"
            className="w-full font-semibold"
            onPress={() => navigate("/forgot-password")}
          >
            Pedir otro enlace
          </Button>
        ) : null}
        {resetMutation.isPending ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-sm dark:bg-zinc-900/80">
            <Loader
              title="Guardando nueva contraseña..."
              description="Esto tarda solo un momento"
            />
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
};
