import {
  Clock,
  EllipsisVertical,
  MessageCircle,
  Pencil,
  Phone,
  User,
  Users,
} from "lucide-react";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import { useState, type Key } from "react";
import { useCustomers } from "../queries";
import {
  DataTable,
  type DataTableColumn,
} from "../../../components/ui/DataTable";
import type { PublicCustomer } from "../customer.types";
import { EmptyState } from "../../../components/ui/EmptyState";
import {
  Avatar,
  Button,
  Dropdown,
  Input,
  Label,
  ListBox,
  Select,
} from "@heroui/react";
import { useDebounceValue } from "../../../hooks/useDebounce";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { formatDate } from "../../../lib/format";
import { CustomerInfo } from "../components/CustomerInfo";

export const CustomersPage = () => {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "phone" | "createdAt">(
    "createdAt",
  );
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("ASC");
  const [page, setPage] = useState(1);

  const debounceSearch = useDebounceValue(search);

  const [customerId, setCustomerId] = useState<string | null>(null);

  const { data, isLoading, isError } = useCustomers({
    search: /*search*/ debounceSearch || undefined,
    sortBy,
    sortOrder,
    page,
    limit: 10,
  });

  const customers = data?.data ?? [];

  const columns: DataTableColumn<PublicCustomer>[] = [
    {
      key: "customer",
      header: "Cliente",
      render: (c) => (
        <>
          <div className="flex items-center gap-3">
            <Avatar color="success" size="sm">
              <Avatar.Fallback>{c.name.charAt(0)}</Avatar.Fallback>
            </Avatar>
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {c.name}
            </p>
          </div>
        </>
      ),
    },
    {
      key: "phone",
      header: "Teléfono",
      render: (c) => (
        <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
          <Phone size={14} />
          {c.phone ?? "Sin teléfono"}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Registrado el",
      render: (c) => (
        <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
          <Clock size={14} />
          {formatDate(c.createdAt)}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      render: (c) => (
        <ActionMenu
          trigger={
            <Button
              className="dark:text-white! text-zinc-900!"
              isIconOnly
              aria-label="Menu"
              variant="secondary"
            >
              <EllipsisVertical className="outline-none" />
            </Button>
          }
          sections={[
            {
              header: "Acciones",
              items: [
                {
                  id: "show-customer",
                  label: "Ver información",
                  description: "Ver los datos del cliente",
                  icon: User,
                  onSelect: () => {
                    setCustomerId(c.id);
                  },
                },
                // {
                //   id: "edit",
                //   label: "Editar cliente",
                //   description: "Nombre, teléfono y canal",
                //   icon: Pencil,
                //   onSelect: () => openEditClient(c),
                // },
                {
                  id: "whatsapp",
                  label: "Enviar WhatsApp",
                  description: c.phone ?? "Sin teléfono",
                  icon: MessageCircle,
                  isDisabled: !c.phone,
                  onSelect: () =>
                    window.open(`https://wa.me/+52${c.phone}`, "_blank"),
                },
              ],
            },
          ]}
        />
      ),
    },
  ];

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Clientes"
          subtitle="Todos los clientes"
          kpis={[
            {
              label: "Total de clientes",
              value: data ? String(data.total) : "—",
              icon: Users,
              tone: "default",
            },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Buscar por nombre o número de telefono"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="min-w-64 flex-1"
          />
          <Select
            aria-label="Ordernar por"
            placeholder="Ordenar por"
            className="w-44"
            selectedKey={sortBy}
            onSelectionChange={(key: Key | null) => {
              if (key) setSortBy(key as "name" | "phone" | "createdAt");
            }}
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
                <ListBox.Item key="phone" id="phone" textValue="Teléfono">
                  Teléfono
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          <Button
            variant="secondary"
            onPress={() => setSortOrder((o) => (o === "ASC" ? "DESC" : "ASC"))}
          >
            {sortOrder === "ASC" ? "↑ Asc" : "↓ Desc"}
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={customers}
          getRowKey={(c) => c.id}
          isLoading={isLoading}
          isError={isError}
          errorMessage="No se pudieron cargar los clientes."
          emptyTitle="No hay clientes"
          emptyDescription="No hay clientes con esos filtros."
          pagination={
            data
              ? {
                  page,
                  totalPages: data.totalPages,
                  total: data.total,
                  label: "clientes",
                  onPageChange: setPage,
                }
              : undefined
          }
          emptyState={
            <EmptyState
              icon={Users}
              title="No hay clientes"
              description="Aún no hay clientes registrados. Crea el primero desde una nueva orden."
            />
          }
        />
      </div>
      {customerId && (
        <CustomerInfo id={customerId} onClose={() => setCustomerId(null)} />
      )}
    </PageTransition>
  );
};
