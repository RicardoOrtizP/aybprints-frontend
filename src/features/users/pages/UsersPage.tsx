import { useState, type Key } from "react";
import {
  ADMIN_ROLES,
  ROLE_LABELS,
  type AdminRole,
  type AdminUser,
} from "../types/user-types";
import { useUsers } from "../queries/user-queries";
import {
  useUpdateUserActive,
  useUpdateUserRole,
} from "../mutations/user-mutations";
import { useAuthUser } from "../../auth/store/auth-store";
import { PageTransition } from "../../../components/PageTransition";
import {
  UserRound,
  CircleSmall,
  User,
  EllipsisVertical,
  X,
  Check,
  MailCheck,
  KeyRound,
} from "lucide-react";
import { Button, Chip, Input, Label, ListBox, Select } from "@heroui/react";
import { formatDate } from "../../../lib/format";
import {
  DataTable,
  type DataTableColumn,
} from "../../../components/ui/DataTable";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { PageHeader } from "../../../components/ui/PageHeader";
import { useDebounceValue } from "../../../hooks/useDebounce";
import { VerifyEmailAction } from "../components/VerifyEmailAction";
import { VerifyEmailDialog } from "../components/VerifyEmailDialog";
import { ChangePasswordDialog } from "../components/ChangePasswordDialog";

const ROLE_COLORS: Record<
  AdminRole,
  "accent" | "danger" | "default" | "success" | "warning"
> = {
  ADMIN: "danger",
  MANAGER: "warning",
  USER: "accent",
  DEV: "danger",
  VIEWER: "default",
};

const ALL_ROLES = "ALL";
export const UsersPage = () => {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "email" | "createdAt">(
    "createdAt",
  );
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("ASC");
  const [page, setPage] = useState(1);

  const [userToDeactivate, setUserToDeactivate] = useState<AdminUser | null>(
    null,
  );
  const [userToVerify, setUserToVerify] = useState<AdminUser | null>(null);
  const [userToChangePassword, setUserToChangePassword] =
    useState<AdminUser | null>(null);

  const searchDebounced = useDebounceValue(search);

  const { data, isLoading, isError } = useUsers({
    search: searchDebounced || undefined,
    role: (role as AdminRole) || undefined,
    sortBy,
    sortOrder,
    page,
    limit: 5,
  });

  const changeRole = useUpdateUserRole();
  const changeActive = useUpdateUserActive();

  const currentUser = useAuthUser();

  const isAdmin = (currentUser?.role ?? "").toUpperCase() === "ADMIN";
  const isSelf = (id: string) => id === currentUser?.id;

  const users = data?.data ?? [];
  const busy = changeRole.isPending || changeActive.isPending;

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: "user",
      header: "Usuario",
      render: (u) => (
        <>
          <p className="font-medium text-slate-900 dark:text-zinc-100">
            {u.name}
            {isSelf(u.id) && (
              <span className="ml-2 text-xs font-normal text-slate-400">
                (tú)
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">{u.email}</p>
        </>
      ),
    },
    {
      key: "role",
      header: "Rol",
      render: (u) =>
        isAdmin && !isSelf(u.id) ? (
          <Select
            aria-label={`Rol de ${u.name}`}
            selectedKey={u.role}
            onSelectionChange={(key: Key | null) => {
              const next = key as AdminRole | null;
              if (next && next !== u.role) {
                changeRole.mutate({ id: u.id, role: next });
              }
            }}
            isDisabled={busy}
            className="w-44"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {ADMIN_ROLES.map((r) => (
                  <ListBox.Item key={r} id={r} textValue={ROLE_LABELS[r]}>
                    <Label>{ROLE_LABELS[r]}</Label>
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        ) : (
          <Chip size="sm" color={ROLE_COLORS[u.role]} variant="primary">
            <CircleSmall size={18} />
            <Chip.Label>{ROLE_LABELS[u.role]}</Chip.Label>
          </Chip>
        ),
    },
    {
      key: "status",
      header: "Estado",
      render: (u) => (
        <Chip
          size="sm"
          color={u.isActive ? "default" : "danger"}
          variant="primary"
        >
          {u.isActive ? "Activo" : "Inactivo"}
        </Chip>
      ),
    },
    {
      key: "createdAt",
      header: "Registro",
      render: (u) => (
        <span className="text-slate-600 dark:text-zinc-300">
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: "verifiedAt",
      header: "Verificado",
      render: (u) => (
        <Chip
          size="sm"
          variant="primary"
          color={u.emailVerifiedAt ? "success" : "danger"}
        >
          {u.emailVerifiedAt ? <Check width={12} /> : undefined}
          {u.emailVerifiedAt ? "Verificado" : "Sin verificar"}
        </Chip>
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      render: (u) => (
        <>
          <ActionMenu
            trigger={
              <Button
                isIconOnly
                aria-label="Menu"
                variant="secondary"
                className="dark:text-white! text-zinc-900!"
              >
                <EllipsisVertical className="outline-none" />
              </Button>
            }
            sections={[
              {
                header: "Acciones",
                items: [
                  {
                    id: `${u.email}-opt`,
                    label: u.isActive ? "Desactivar" : "Reactivar",
                    description: `${u.isActive ? "Desactivar" : "Reactivar"} usuario`,
                    icon: u.isActive ? X : Check,
                    isDisabled: !isAdmin || isSelf(u.id) || busy,
                    onSelect: () => {
                      if (u.isActive) {
                        setUserToDeactivate(u);
                      } else {
                        changeActive.mutate({ id: u.id, isActive: true });
                      }
                    },
                  },
                  // Solo si su correo aún no está verificado
                  ...(u.emailVerifiedAt === null
                    ? [
                        {
                          id: `${u.email}-verify`,
                          label: "Verificar correo",
                          description: "Marcar el correo como verificado",
                          icon: MailCheck,
                          isDisabled: !isAdmin || isSelf(u.id) || busy,
                          onSelect: () => setUserToVerify(u),
                        },
                      ]
                    : []),
                  {
                    id: `${u.email}-password`,
                    label: "Cambiar contraseña",
                    description:
                      "Poner una contraseña nueva sin pedir la anterior",
                    icon: KeyRound,
                    isDisabled: !isAdmin || isSelf(u.id) || busy,
                    onSelect: () => setUserToChangePassword(u),
                  },
                ],
              },
            ]}
          />
        </>
      ),
    },
  ];

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Usuarios"
          subtitle="Quíen puede entrar al sistema y con que rol. Los nuevos usuarios se registran desde la pantalla de registro, aquí solo se gestionan."
          kpis={[
            {
              label: "Total de usuarios",
              value: data ? String(data.total) : "-",
              icon: User,
              tone: "default",
            },
          ]}
        />
        {/* Filtros */}
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="min-w-64 flex-1"
          />

          <Select
            aria-label="filtrar por rol"
            placeholder="Todos los roles"
            selectedKey={role || ALL_ROLES}
            onSelectionChange={(key: Key | null) => {
              setRole(key === ALL_ROLES ? "" : ((key as string) ?? ""));
              setPage(1);
            }}
            className="w-52"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item
                  key={ALL_ROLES}
                  id={ALL_ROLES}
                  textValue="Todos los roles"
                >
                  Todos los roles
                </ListBox.Item>
                {ADMIN_ROLES.map((r) => (
                  <ListBox.Item key={r} id={r} textValue={ROLE_LABELS[r]}>
                    {ROLE_LABELS[r]}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
          <Select
            aria-label="Ordenar por"
            placeholder="Ordernar por"
            selectedKey={sortBy}
            onSelectionChange={(key: Key | null) => {
              if (key) setSortBy(key as "name" | "email" | "createdAt");
            }}
            className="w-44"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item
                  key="createdAt"
                  id="createdAt"
                  textValue="Más recientes"
                >
                  Más recientes
                </ListBox.Item>
                <ListBox.Item key="name" id="name" textValue="Nombre (A-Z)">
                  Nombre (A-Z)
                </ListBox.Item>
                <ListBox.Item key="email" id="email" textValue="Correo (A-Z)">
                  Correo (A-Z)
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          {/* Dirección del orden: en v3 ya no existe variant="flat",
              se usa "secondary". */}
          <Button
            variant="secondary"
            onPress={() => setSortOrder((o) => (o === "ASC" ? "DESC" : "ASC"))}
          >
            {sortOrder === "ASC" ? "↑ Asc" : "↓ Desc"}
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={users}
          getRowKey={(u) => u.id}
          isLoading={isLoading}
          isError={isError}
          errorMessage="No se pudieron cargar los usuarios."
          emptyTitle="No hay usuarios"
          emptyDescription="No hay usuarios con esos filtros."
          pagination={
            data
              ? {
                  page,
                  totalPages: data.totalPages,
                  total: data.total,
                  label: "usuarios",
                  onPageChange: setPage,
                }
              : undefined
          }
          emptyState={
            <EmptyState
              icon={User}
              title="No hay usuarios"
              description="Aún no hay usuarios registrados."
            />
          }
        />

        <ConfirmDialog
          isOpen={userToDeactivate !== null}
          onOpenChange={(open) => {
            if (!open) setUserToDeactivate(null);
          }}
          title={`¿Desactivar a ${userToDeactivate?.name ?? ""}?`}
          description={
            <>
              {userToDeactivate?.name} ya no podrá entrar al sistema. Sus
              pedidos y su historial se conservan, y puedes reactivarlo cuando
              quieras.
            </>
          }
          confirmLabel="Desactivar"
          tone="danger"
          isConfirming={changeActive.isPending}
          onConfirm={() => {
            if (!userToDeactivate) return;
            changeActive.mutate(
              { id: userToDeactivate.id, isActive: false },
              { onSettled: () => setUserToDeactivate(null) },
            );
          }}
        />
        <VerifyEmailDialog
          user={userToVerify}
          onClose={() => setUserToVerify(null)}
        />
        <ChangePasswordDialog
          user={userToChangePassword}
          onClose={() => setUserToChangePassword(null)}
        />
      </div>
    </PageTransition>
  );
};
