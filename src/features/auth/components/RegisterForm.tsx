import { Button, Input } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { getApiFieldErrors } from "../../../lib/api-error";
import {
  registerSchema,
  type RegisterFormValues,
} from "../schemas/auth-schemas";
import { useRegister, useResendVerification } from "../mutations";
import { FormField } from "../../../components/ui/FormField";
import { MailCheck } from "lucide-react";

export const RegisterForm = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegister();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate(
      { name: values.name, email: values.email, password: values.password },
      {
        // onSuccess: () => navigate("/", { replace: true }),
        onError: (error: any) => {
          const fieldErrors = getApiFieldErrors(error);
          if (fieldErrors.email)
            setError("email", { message: fieldErrors.email });
          if (fieldErrors.name) setError("name", { message: fieldErrors.name });
          if (fieldErrors.password)
            setError("password", { message: fieldErrors.password });
        },
      },
    );
  };
  const resendMutation = useResendVerification();

  if (registerMutation.isSuccess && registerMutation.data) {
    const email = registerMutation.data.email;
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <MailCheck size={48} className="text-green-600" />
        <div>
          <h2 className="text-2xl font-bold">Revisa tu correo</h2>
          <p className="mt-1 text-sm text-muted">
            {registerMutation.data.message}
          </p>
          <p className="mt-2 text-sm font-semibold">{email}</p>
          <p className="mt-1 text-sm text-muted">
            Si no ves el correo, revisa la carpeta de spam. El enlace vence en
            24 horas.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          isPending={resendMutation.isPending}
          isDisabled={resendMutation.isSuccess}
          className="w-full font-semibold"
          onPress={() => resendMutation.mutate(email)}
        >
          {resendMutation.isSuccess ? "Enlace reenviado" : "Reenviar enlace"}
        </Button>
        <p className="text-sm text-muted">
          ¿Ya verificaste tu correo?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Iniciar sesión
          </button>
        </p>
      </div>
    );
  }
  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Crea tu cuenta</h2>
          <p className="mt-1 text-sm text-slate-500">
            Solo necesitas tu nombre, correo y una contraseña segura.
          </p>
        </div>

        <FormField
          control={control}
          name="name"
          label="Nombre completo"
          placeholder="Nombre completo"
          autoComplete="email"
        />

        <FormField
          control={control}
          name="email"
          label="Correo electrónico"
          placeholder="nombre@mail.com"
          autoComplete="email"
        />

        <FormField
          control={control}
          name="password"
          label="Contraseña"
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

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isPending={registerMutation.isPending}
          className="w-full font-semibold"
        >
          {registerMutation.isPending ? "Creando cuenta..." : "Crear cuenta"}
        </Button>

        <p className="text-center text-sm text-slate-500">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" color="primary" className="font-semibold">
            Iniciar sesión
          </Link>
        </p>
      </form>
    </>
  );
};
