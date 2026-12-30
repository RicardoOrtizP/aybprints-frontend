import { useNavigate } from "react-router-dom";
import { useRequestPasswordReset } from "../mutations";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "../schemas/auth-schemas";
import { MailCheck } from "lucide-react";
import { Button } from "@heroui/react";
import { FormField } from "../../../components/ui/FormField";
import { getApiErrorMessage } from "../../../lib/api-error";
import { Loader } from "../../../components/ui/PageLoader";
import { AuthLayout } from "../../../components/layout/AuthLayout";

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const requestMutation = useRequestPasswordReset();
  // Segunda instancia solo para el reenvío: así su isSuccess empieza
  // en false y el botón no nace deshabilitado (la primera mutación ya
  // está en éxito cuando se muestra esta pantalla).
  const resendMutation = useRequestPasswordReset();
  const [sentEmail, setSentEmail] = useState("");

  const { control, handleSubmit } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const onSubmit = (values: ForgotPasswordFormValues) => {
    setSentEmail(values.email);
    requestMutation.mutate(values.email);
  };

  // Éxito: el enlace va en camino. La pantalla no dice si el correo
  // existe: eso lo decide el backend sin contarlo.
  if (requestMutation.isSuccess && requestMutation.data) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <MailCheck size={48} className="text-green-600" />
          <div>
            <h2 className="text-2xl font-bold">Solicitud enviada</h2>
            <p className="mt-1 text-sm text-muted">
              {requestMutation.data.message}
            </p>
            <p className="mt-2 text-sm font-semibold">{sentEmail}</p>
            <p className="mt-1 text-sm text-muted">
              Acércate con el administrador: él te generará una contraseña
              temporal y te la pasará en persona.
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            isPending={resendMutation.isPending}
            isDisabled={resendMutation.isSuccess}
            className="w-full font-semibold"
            onPress={() => resendMutation.mutate(sentEmail)}
          >
            {resendMutation.isSuccess
              ? "Solicitud reenviada"
              : "Reenviar solicitud"}
          </Button>
          <Button variant="ghost" onPress={() => navigate("/login")}>
            Volver a iniciar sesión
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="relative flex flex-col gap-4 p-8">
        <div>
          <h2 className="text-2xl font-bold">Recuperar contraseña</h2>
          <p className="mt-1 text-sm text-muted">
            Escribe el correo de tu cuenta y enviaremos una solicitud al
            administrador.
            {/* y te enviaremos un enlace para crear
            una contraseña nueva. */}
          </p>
        </div>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            control={control}
            name="email"
            label="Correo electrónico"
            placeholder="tu@correo.com"
            autoComplete="email"
          />
          {requestMutation.isError ? (
            <p className="text-sm text-red-600">
              {getApiErrorMessage(requestMutation.error)}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isPending={requestMutation.isPending}
            className="w-full font-semibold"
          >
            {requestMutation.isPending
              ? "Enviando..."
              : "Enviar solicitud al administrador"}
          </Button>
        </form>
        <Button variant="ghost" onPress={() => navigate("/login")}>
          Volver a iniciar sesión
        </Button>
        {requestMutation.isPending ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-sm dark:bg-zinc-900/80">
            <Loader
              title="Enviando solicitud..."
              description="Esto tarda solo un momento"
            />
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
};
