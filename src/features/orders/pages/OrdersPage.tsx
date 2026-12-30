import { useState, type Key } from "react";
import { Button, Input, Label, ListBox, Select } from "@heroui/react";
import { motion } from "framer-motion";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Link } from "react-router-dom";
import { useOrderUiStore } from "../store";
import { useOrders } from "../queries";
import { useUpdateOrderStatus } from "../mutations";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_TYPE_LABELS,
  type Order,
  type OrderStatus,
} from "../types";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  EllipsisVertical,
  Grid3x2,
  HandCoins,
  Inbox,
  Info,
  LayoutGrid,
  PackageCheck,
  ReceiptText,
  SquarePen,
} from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState";
import { fadeUpItem, staggerContainer } from "../../cash/pages/CashPage";
import { OrderCard } from "../components/OrderCard";
import {
  DataTable,
  type DataTableColumn,
} from "../../../components/ui/DataTable";
import { formatDate, isOverdue } from "../../../lib/format";
import { StatusBadge } from "../components/StatusBadge";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { useDebounceValue } from "../../../hooks/useDebounce";
import { OrderDetailDialog } from "../components/OrderDetailDialog";
import { EditOrderModal } from "../components/EditOrderModal";
import { OrderReceiptDialog } from "../components/OrderReceiptDialog";
import { DeliveryOrderDialog } from "../components/DeliverOrderDialog";
import { RegisterPaymentDialog } from "../components/RegisterPaymentDialog";

type TypeView = "TABLE" | "GRID";
const ALL_STATUSES = "ALL";
export const OrderPage = () => {
  const search = useOrderUiStore((s) => s.ordersSearch);
  const setSearch = useOrderUiStore((s) => s.setOrdersSearch);
  const openNewOrder = useOrderUiStore((s) => s.openNewOrder);

  const [sortBy, setSortBy] = useState<
    "createdAt" | "status" | "folio" | "name"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");

  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [typeView, setTypeView] = useState<TypeView>("TABLE");
  const hasFilters = search !== "" || status !== "";

  const [orderSelected, setOrderSelected] = useState<Order | null>(null);
  const [actionSelected, setActionSelected] = useState<string>("");

  const debouncedSearch = useDebounceValue(search);
  const { data, isLoading, isError } = useOrders({
    status,
    sortBy,
    sortOrder,
    search: debouncedSearch,
    page,
    limit: 10,
  });

  const move = useUpdateOrderStatus();
  const orders = data?.data ?? [];

  // contarPorStatus, contar por estatus, cuantas ordenes de las ya cargadas en esa pagina tienen ese status
  const contarPorEstatus = (estatus: OrderStatus): number =>
    orders.filter((o) => o.status === estatus).length;

  const valorKpi = (valor: number): string => (data ? String(valor) : "-");

  const columns: DataTableColumn<Order>[] = [
    {
      key: "order",
      header: "Folio",
      render: (o) => (
        <>
          <div className="flex items-center gap-3">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {o.folio}
            </p>
          </div>
        </>
      ),
    },
    {
      key: "customer",
      header: "Cliente",
      render: (o) => (
        <>
          <p className="font-medium text-slate-900 dark:text-zinc-100">
            {o.customer.name}
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {o.customer.phone}
          </p>
        </>
      ),
    },
    {
      key: "items",
      header: "Articulo(s)",
      render: (o) => (
        <p className="font-xs text-slate-900 dark:text-zinc-100">
          {o.items.map((i) => i.name).join(" • ")}
        </p>
      ),
    },
    {
      key: "pay",
      header: "Pago / Factura",
      render: (o) => (
        <div className="flex flex-col">
          <span>{PAYMENT_TYPE_LABELS[o.paymentType]}</span>
          {!!o.needsInvoice && (
            <label className="flex items-center">
              <ReceiptText size={14} />
              <span>Facturado</span>
            </label>
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Fecha de registro",
      render: (o) => (
        <p className="font-medium text-slate-900 dark:text-zinc-100">
          {formatDate(o.createdAt)}
        </p>
      ),
    },
    {
      key: "expectedDeliveryDate",
      header: "Fecha para entrega",
      render: (o) => (
        <p className="font-medium text-slate-900 dark:text-zinc-100">
          {formatDate(o.expectedDeliveryDate)}
        </p>
      ),
    },
    {
      key: "realDeliveredDate",
      header: "Entregado el",
      render: (o) => (
        <p className="font-medium text-slate-900 dark:text-zinc-100">
          {o.deliveredAt ? formatDate(o.deliveredAt) : " - "}
        </p>
      ),
    },
    {
      key: "status",
      header: "Estatus",
      render: (o) => {
        const overdue =
          isOverdue(o.expectedDeliveryDate) &&
          o.status !== "ENTREGADO" &&
          o.status !== "CANCELADO";
        return (
          <>
            <StatusBadge status={o.status} />
            <span
              className={`text-xs ${overdue ? "font-semibold text-red-600" : "text-slate-500"}`}
            >
              {overdue ? " • Atrasada" : ""}
            </span>
          </>
        );
      },
    },
    {
      key: "actions",
      header: "Acciones",
      render: (o) => (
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
                  id: `o-${o.id}-opt`,
                  label: "Ver orden",
                  description: "Ver detalle de orden",
                  icon: Info,
                  onSelect: () => {
                    setActionSelected("view");
                    setOrderSelected(o);
                  },
                },
                {
                  id: `o-${o.id}-edit`,
                  label: "Editar orden",
                  description: "Editar datos de la orden",
                  icon: SquarePen,
                  onSelect: () => {
                    setActionSelected("edit");
                    setOrderSelected(o);
                  },
                },
                {
                  id: `o-${o.id}-receipt`,
                  label: "Recibo",
                  description: "Ver recibo de orden",
                  icon: ReceiptText,
                  onSelect: () => {
                    setActionSelected("receipt");
                    setOrderSelected(o);
                  },
                },
                {
                  id: `o-${o.id}-pay`,
                  label: "Registrar abono",
                  description:
                    "Registrar abono a la orden, no aplica a creditos.",
                  icon: HandCoins,
                  isDisabled: o.paymentType === "CREDITO",
                  onSelect: () => {
                    setActionSelected("pay");
                    setOrderSelected(o);
                  },
                },
                {
                  id: `o-${o.id}-delivery`,
                  label: "Entregar orden",
                  description: "Marcar orden como entregada",
                  icon: PackageCheck,
                  isDisabled:
                    o.status === "CANCELADO" || o.status === "ENTREGADO",
                  onSelect: () => {
                    setActionSelected("delivery");
                    setOrderSelected(o);
                  },
                },
              ],
            },
          ]}
        ></ActionMenu>
      ),
    },
  ];

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Ordenes"
          subtitle="Todas las órdenes de la imprenta."
          actions={
            <>
              <Button variant="primary" onPress={openNewOrder}>
                Nueva orden
              </Button>
              <Link to="/kanban" className="button button--secondary">
                Ver kanban
              </Link>
            </>
          }
          kpis={[
            {
              label: "Total de órdenes",
              value: data ? String(data.total) : "-",
              icon: ClipboardList,
              tone: "default",
            },
            {
              label: "Pendientes",
              value: valorKpi(contarPorEstatus("PENDIENTE")),
              icon: Clock,
              tone: "amber",
            },
            {
              label: "Listas para entrega",
              value: valorKpi(contarPorEstatus("LISTO_PARA_ENTREGA")),
              icon: PackageCheck,
              tone: "cyan",
            },
            {
              label: "Entregadas",
              value: valorKpi(contarPorEstatus("ENTREGADO")),
              icon: CheckCircle2,
              tone: "green",
            },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Buscar por folio, cliente o teléfono..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            variant="primary"
            className="min-w-64 flex-1"
          />
          <Select.Root
            aria-label="Filtrar por estados"
            placeholder="Todos los estatus"
            selectedKey={status == "" ? ALL_STATUSES : status}
            onSelectionChange={(key) => {
              setStatus(key === ALL_STATUSES ? "" : ((key as string) ?? ""));
              setPage(1);
            }}
            className="w-56"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item
                  key={ALL_STATUSES}
                  id={ALL_STATUSES}
                  textValue="Todos los estatus"
                >
                  Todos los estatus
                </ListBox.Item>
                {ORDER_STATUSES.map((s) => (
                  <ListBox.Item
                    key={s}
                    id={s}
                    textValue={ORDER_STATUS_LABELS[s]}
                  >
                    {ORDER_STATUS_LABELS[s]}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select.Root>

          <Select
            aria-label="Ordenar por"
            placeholder="Ordenar por"
            className="w-44"
            selectedKey={sortBy}
            onSelectionChange={(key: Key | null) => {
              if (key)
                setSortBy(key as "createdAt" | "name" | "status" | "folio");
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
                  Más reciente
                </ListBox.Item>
                <ListBox.Item key="folio" id="folio" textValue="Folio">
                  Folio
                </ListBox.Item>
                <ListBox.Item key="name" id="name" textValue="Cliente">
                  Cliente
                </ListBox.Item>
                <ListBox.Item key="status" id="status" textValue="Estatus">
                  Estatus
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          <Button
            variant="secondary"
            size="sm"
            onPress={() => setSortOrder((o) => (o === "ASC" ? "DESC" : "ASC"))}
          >
            {sortOrder === "ASC" ? "↑ Asc" : "↓ Desc"}
          </Button>
          {/* {hasFilters && (
            <Button
              variant="secondary"
              onPress={() => {
                setSearch("");
                setStatus("");
                setPage(1);
              }}
            >
              Limpiar filtros
            </Button>
          )} */}
          <Button
            variant="secondary"
            isIconOnly
            onClick={() =>
              typeView === "TABLE" ? setTypeView("GRID") : setTypeView("TABLE")
            }
          >
            {typeView === "TABLE" ? <Grid3x2 /> : <LayoutGrid />}
          </Button>
        </div>

        {isLoading && (
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Cargando órdenes"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-3 h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2 h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-3 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-3 h-8 w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        )}
        {isError && (
          <p className="text-red-600">No se pudieron cargar las órdenes.</p>
        )}
        {!isLoading && !isError && orders.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="No hay órdenes"
            description="No hay órdenes con esos filtros."
            action={
              <Button variant="primary" onPress={openNewOrder}>
                Nueva orden
              </Button>
            }
          />
        )}
        {!isLoading && !isError && orders.length > 0 && (
          <>
            {typeView === "GRID" ? (
              <motion.div
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                variants={staggerContainer}
                initial="hidden"
                animate="show"
              >
                <>
                  {orders.map((o) => (
                    <motion.div key={o.id} variants={fadeUpItem}>
                      <OrderCard order={o} />
                    </motion.div>
                  ))}
                </>
              </motion.div>
            ) : (
              <motion.div
                className="flex flex-col"
                variants={staggerContainer}
                initial="hidden"
                animate="show"
              >
                <motion.div variants={fadeUpItem}>
                  <DataTable
                    columns={columns}
                    data={orders}
                    getRowKey={(o) => o.id}
                    isLoading={isLoading}
                    isError={isError}
                    errorMessage="No se pudieron cargar las órdenes."
                    emptyTitle="No hay pedidos"
                    emptyDescription="No hay pedidos con esos filtros."
                    pagination={
                      data
                        ? {
                            page,
                            totalPages: data.totalPages,
                            total: data.total,
                            label: "pedidos",
                            onPageChange: setPage,
                          }
                        : undefined
                    }
                  />
                </motion.div>
              </motion.div>
            )}
          </>
        )}
        {data && data.totalPages > 1 && typeView === "GRID" && (
          <div className="flex items-center justify-center gap-3">
            <Button
              isDisabled={page <= 1}
              variant="secondary"
              onPress={() => setPage((p) => -1)}
              className="dark:text-slate-100 text-zinc-900"
            >
              Anterior
            </Button>
            <span className="text-sm text-slate-600 dark:text-slate-100">
              Página {page} de {data.totalPages} ({data.total} órdenes)
            </span>
            <Button
              isDisabled={page >= data.totalPages}
              variant="secondary"
              onPress={() => setPage((p) => p + 1)}
              className="dark:text-slate-100 text-zinc-900"
            >
              Siguiente
            </Button>
          </div>
        )}
      </div>
      {orderSelected && actionSelected === "view" && (
        <OrderDetailDialog
          order={orderSelected}
          onClose={() => {
            setActionSelected("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && actionSelected === "edit" && (
        <EditOrderModal
          orderId={orderSelected.id}
          onClose={() => {
            setActionSelected("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && actionSelected === "receipt" && (
        <OrderReceiptDialog
          order={orderSelected}
          onClose={() => {
            setActionSelected("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && actionSelected === "delivery" && (
        <DeliveryOrderDialog
          order={orderSelected}
          onClose={() => {
            setActionSelected("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && actionSelected === "pay" && (
        <RegisterPaymentDialog
          order={orderSelected}
          onClose={() => {
            setActionSelected("");
            setOrderSelected(null);
          }}
        />
      )}
    </PageTransition>
  );
};
