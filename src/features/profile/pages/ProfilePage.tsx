// ---------------------------------------------------------------------------
// ProfilePage = página de perfil (/perfil, HeroUI v3.2.8).
// Lee al usuario con useCurrentUser (GET /auth/me) y ofrece sus acciones:
//   1) Ver sus datos (nombre, correo, rol, verificación, fecha de alta).
//   2) Editar su nombre (PATCH /auth/me).
//   3) Cambiar su contraseña (POST /auth/change-password): al éxito se
//      cierran todas las sesiones y se va a /login.
//   4) Cerrar sesión aquí o en todos los dispositivos.
// El correo NO se edita (es la identidad de login y va ligada a la
// verificación) y el rol tampoco (eso lo cambia un ADMIN en /users).
// ---------------------------------------------------------------------------

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Chip } from "@heroui/react";
import {
  CircleCheck,
  LogOut,
  MailCheck,
  MonitorSmartphone,
} from "lucide-react";
import { FormField } from "../../../components/ui/FormField";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { PageLoader } from "../../../components/ui/PageLoader";
import { useCurrentUser } from "../../auth/queries";
import { useLogout } from "../../auth/mutations";
import {
  useChangePassword,
  useLogoutAll,
  useUpdateMyProfile,
} from "../mutations";
import {
  changePasswordSchema,
  updateNameSchema,
  type ChangePasswordFormValues,
  type UpdateNameFormValues,
} from "../schemas";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { PageHeader } from "../../../components/ui/PageHeader";
import { formatDate } from "../../../lib/format";
import { PageTransition } from "../../../components/PageTransition";

// Color del Chip según el rol (los mismos que en la tabla de usuarios).
const ROLE_CHIP_COLOR = {
  ADMIN: "accent",
  MANAGER: "success",
  USER: "default",
} as const;

// initials = iniciales del nombre para el avatar (sin foto): las dos
// primeras palabras, ej. "Richard Ortiz" -> "RO".
function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { data: user, isLoading, isError } = useCurrentUser();
  const logout = useLogout();
  const logoutAll = useLogoutAll();
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  if (isLoading) return <PageLoader title="Cargando perfil..." />;
  if (isError || !user) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        No se pudo cargar tu perfil. Intenta recargar la página.
      </p>
    );
  }

  const goLogin = () => navigate("/login", { replace: true });

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Mi perfil"
          subtitle={`${user.email} • Rol: ${user.role}`}
          kpis={[]}
        />

        {/* Quién soy: avatar con iniciales, nombre, correo y verificación. */}
        <div className="border flex flex-col rounded-xl bg-white dark:bg-zinc-900">
          <div className="flex flex-wrap items-center gap-4 p-4 sm:p-6">
            <div
              aria-hidden
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-white"
            >
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold dark:text-slate-200">
                {user.name}
              </p>
              <p className="truncate text-sm text-muted dark:text-slate-300">
                {user.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip color={ROLE_CHIP_COLOR[user.role]}>{user.role}</Chip>
              {user.emailVerifiedAt ? (
                <span className="inline-flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400">
                  <CircleCheck size={16} /> Correo verificado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-sm text-amber-600 dark:text-amber-400">
                  <MailCheck size={16} /> Correo sin verificar
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Mis datos: solo lectura (el correo y el rol no se editan aquí). */}
        <div className="border rounded-xl bg-white dark:bg-zinc-900 p-6">
          <div>
            <h2 className="text-zinc-900 dark:text-slate-200 text-lg font-bold">
              Mis datos
            </h2>
            <p className="text-zinc-900 dark:text-slate-300 mb-3">
              La información de tu cuenta en el taller.
            </p>
          </div>
          <div className="flex flex-col gap-2 p-4 pt-0 sm:px-6 sm:pb-6">
            <ProfileRow label="Nombre" value={user.name} />
            <ProfileRow label="Correo" value={user.email} />
            <ProfileRow label="Rol" value={user.role} />
            <ProfileRow
              label="Estado"
              value={user.isActive ? "Activa" : "Inactiva"}
            />
            <ProfileRow
              label="Correo verificado"
              value={
                user.emailVerifiedAt
                  ? formatDate(user.emailVerifiedAt)
                  : "Pendiente"
              }
            />
            <ProfileRow
              label="Miembro desde"
              value={formatDate(user.createdAt)}
            />
          </div>
        </div>

        <EditNameCard userName={user.name} />
        <ChangePasswordCard onChanged={goLogin} />

        {/* Sesión: salir aquí o en todos los dispositivos. */}
        <Card.Root>
          <Card.Header>
            <Card.Title>Sesión</Card.Title>
            <Card.Description>
              Tu sesión actual y los demás dispositivos donde entraste.
            </Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-wrap gap-2 p-4 pt-0 sm:px-6 sm:pb-6">
            <Button
              variant="secondary"
              onPress={() => logout.mutate(undefined, { onSettled: goLogin })}
              isPending={logout.isPending}
            >
              <LogOut size={16} /> Cerrar sesión
            </Button>
            <Button variant="danger" onPress={() => setConfirmLogoutAll(true)}>
              <MonitorSmartphone size={16} /> Cerrar sesión en todos los
              dispositivos
            </Button>
          </Card.Content>
        </Card.Root>

        <ConfirmDialog
          isOpen={confirmLogoutAll}
          onOpenChange={setConfirmLogoutAll}
          title="¿Cerrar sesión en todos los dispositivos?"
          description="Se cerrará tu sesión en este dispositivo y en todos los demás donde hayas entrado. Tendrás que iniciar sesión de nuevo."
          confirmLabel="Cerrar en todos lados"
          tone="danger"
          isConfirming={logoutAll.isPending}
          onConfirm={() =>
            logoutAll.mutate(undefined, {
              onSuccess: goLogin,
              onSettled: () => setConfirmLogoutAll(false),
            })
          }
        />
      </div>
    </PageTransition>
  );
}

// ProfileRow = una fila de dato (etiqueta + valor) de la tarjeta Mis datos.
function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-2 last:border-b-0 last:pb-0 dark:border-zinc-800">
      <span className="text-sm text-zinc-900 dark:text-slate-300 font-semibold">
        {label}
      </span>
      <span className="text-right text-sm font-medium dark:text-slate-300 text-zinc-900">
        {value}
      </span>
    </div>
  );
}

// EditNameCard = tarjeta para cambiar el nombre (PATCH /auth/me).
function EditNameCard({ userName }: { userName: string }) {
  const updateName = useUpdateMyProfile();
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = useForm<UpdateNameFormValues>({
    resolver: zodResolver(updateNameSchema),
    defaultValues: { name: userName },
  });

  // Cuando cambia el usuario (o se guarda), el formulario se resetea
  // con el nombre actual: sin esto, el campo quedaría con el valor viejo.
  useEffect(() => {
    reset({ name: userName });
  }, [userName, reset]);

  const onSubmit = (values: UpdateNameFormValues) => {
    updateName.mutate(
      { name: values.name },
      {
        onError: (error) => {
          const fieldErrors = getApiFieldErrors(error);
          if (fieldErrors.name) setError("name", { message: fieldErrors.name });
        },
      },
    );
  };

  return (
    <div className="border rounded-xl bg-white dark:bg-zinc-900/50 p-6">
      <div>
        <h2 className="text-zinc-900 dark:text-slate-200 text-lg font-bold">
          Editar nombre
        </h2>
        <p className="text-zinc-900 dark:text-slate-300 mb-3">
          Así aparecerás en el taller y en las órdenes.
        </p>
      </div>
      <div className="p-4 pt-0 sm:px-2 sm:pb-2">
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3"
        >
          <FormField control={control} name="name" label="Nombre completo" />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              isPending={updateName.isPending}
              isDisabled={!isDirty}
            >
              Guardar nombre
            </Button>
            {updateName.isSuccess && (
              <span className="text-sm text-emerald-600 dark:text-emerald-400">
                Nombre actualizado
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// ChangePasswordCard = tarjeta para cambiar la contraseña.
// Al éxito el backend revoca todas las sesiones (incluida esta):
// el componente navega a /login con onChanged.
function ChangePasswordCard({ onChanged }: { onChanged: () => void }) {
  const changePassword = useChangePassword();
  const { control, handleSubmit, reset, setError } =
    useForm<ChangePasswordFormValues>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: {
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      },
    });

  const onSubmit = (values: ChangePasswordFormValues) => {
    changePassword.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          reset();
          onChanged();
        },
        onError: (error) => {
          const fieldErrors = getApiFieldErrors(error);
          // La actual incorrecta llega como 403 con el mensaje general:
          // se marca en el campo de la contraseña actual.
          setError("currentPassword", {
            message: fieldErrors.currentPassword ?? getApiErrorMessage(error),
          });
        },
      },
    );
  };

  return (
    <div className="border rounded-xl bg-white dark:bg-zinc-900/50 p-6">
      <div>
        <h2 className="text-zinc-900 dark:text-slate-200 text-lg font-bold">
          Cambiar contraseña
        </h2>
        <p className="text-zinc-900 dark:text-slate-300 mb-3">
          Al cambiarla se cierran todas las sesiones, incluida esta: tendrás que
          iniciar sesión de nuevo.
        </p>
      </div>
      <div className="p-2 pt-0 sm:px-2 sm:pb-2">
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3"
        >
          <FormField
            control={control}
            name="currentPassword"
            label="Contraseña actual"
            type="password"
            autoComplete="current-password"
          />
          <FormField
            control={control}
            name="newPassword"
            label="Nueva contraseña"
            type="password"
            autoComplete="new-password"
          />
          <FormField
            control={control}
            name="confirmPassword"
            label="Confirmar nueva contraseña"
            type="password"
            autoComplete="new-password"
          />
          <div>
            <Button
              type="submit"
              variant="primary"
              isPending={changePassword.isPending}
            >
              Cambiar contraseña
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
