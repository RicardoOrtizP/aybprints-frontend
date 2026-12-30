import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input } from "@heroui/react";
import { loginSchema, type LoginFormValues } from "../schemas/auth-schemas";
import { useLogin } from "../mutations";
import { FormField } from "../../../components/ui/FormField";
import { Loader } from "../../../components/ui/PageLoader";

export const LoginForm = () => {
  const navigate = useNavigate();
  const login = useLogin();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const onSubmit = (values: LoginFormValues) => {
    login.mutate(values, {
      onSuccess: () => navigate("/lae", { replace: true }),
    });
  };

  return (
    <div className="relative">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-200">
            Bienvenido de nuevo
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
            Ingresa con tu correo y contraseña para continuar.
          </p>
        </div>

        <FormField
          control={control}
          name="email"
          label="Correo electrónico"
          placeholder="usuario@mail.com"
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

        <p className="text-center text-sm">
          <Link
            to="/forgot-password"
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </p>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isPending={login.isPending}
          className="w-full font-semibold"
        >
          {login.isPending ? "Entrando..." : "Iniciar sesión"}
        </Button>

        <p className="text-center text-sm text-slate-500 dark:text-slate-200">
          ¿No tienes cuenta?{" "}
          <Link to="/register" color="primary" className="font-semibold">
            Crear cuenta
          </Link>
        </p>
      </form>
      {login.isPending && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-sm dark:bg-zinc-900/80">
          <Loader
            title="Iniciando sesión..."
            description="Comprobando tus datos"
          />
        </div>
      )}
    </div>
  );
};
