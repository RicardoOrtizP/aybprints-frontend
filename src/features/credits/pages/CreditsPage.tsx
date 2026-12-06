import {
  Button,
  Input,
  Label,
  ListBox,
  ProgressBar,
  Select,
} from "@heroui/react";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import { useMemo, useState, type Key } from "react";
import { useCredits, useCreditsByCustomer } from "../queries";
import {
  AlertTriangle,
  CreditCard,
  CreditCardIcon,
  EllipsisVertical,
  LayoutGrid,
  Table,
  Users,
  Wallet,
} from "lucide-react";
import { formatDate, formatMoney } from "../../../lib/format";
import type { Credit, CreditByCustomer, CustomerGroup } from "../types";
import { EmptyState } from "../../../components/ui/EmptyState";
import { motion } from "framer-motion";
import { fadeUpItem, staggerContainer } from "../../cash/pages/CashPage";
import { useDebounceValue } from "../../../hooks/useDebounce";
import {
  DataTable,
  type DataTableColumn,
} from "../../../components/ui/DataTable";
import { CreditDetailDialog } from "../components/CreditDetailDialog";
import { ActionMenu } from "../../../components/ui/ActionMenu";

// Creditos o clientes por pagina
const PAGE_SIZE = 10;
// status labels
const CREDIT_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  PARCIAL: "Parcial",
  SALDADO: "Saldado",
};

type Grouping = "by-customer" | "individual";
type View = "grid" | "table";

// groupNextDueDate = próximo cobro del grupo: la fecha más cercana entre
// los créditos del cliente que todavía tienen pendiente.
const groupNextDueDate = (g: CreditByCustomer): string | null => {
  const dates = g.credits
    .filter((c) => c.pendingCents > 0 && c.nextDueDate)
    .map((c) => c.nextDueDate as string)
    .sort();
  return dates[0] ?? null;
};

// groupOverdue = ¿el cliente tiene algún crédito vencido?
const groupOverdue = (g: CreditByCustomer): boolean =>
  g.credits.some((c) => c.overdue);

// paidPercent = porcentaje pagado (0-100) de un total y lo saldado.
const paidPercent = (totalCents: number, paidCents: number): number =>
  totalCents > 0 ? Math.round((paidCents / totalCents) * 100) : 0;

export const CreditsPage = () => {
  // Dentro del componente, junto a los demás useState:
  const [detailCreditId, setDetailCreditId] = useState<string | null>(null);

  const [grouping, setGrouping] = useState<Grouping>("individual");
  const [view, setView] = useState<View>("table");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const searchDebounced = useDebounceValue(search);
  //   const { data, isLoading, isError } = useCredits(status, searchDebounced);
  const groupedQuery = useCreditsByCustomer(
    status,
    searchDebounced,
    page,
    PAGE_SIZE,
    grouping === "by-customer",
  );
  const individualQuery = useCredits(
    status,
    searchDebounced,
    page,
    PAGE_SIZE,
    grouping === "individual",
  );
  const activeQuery =
    grouping === "by-customer" ? groupedQuery : individualQuery;
  const { isLoading, isError } = activeQuery;

  const groups = groupedQuery.data?.data ?? [];
  const credits = individualQuery.data?.data ?? [];
  const total = activeQuery.data?.total ?? 0;
  const totalPages = activeQuery.data?.totalPages ?? 1;

  // KPIs de la página cargada (con los filtros aplicados).
  const totalEnCreditos =
    grouping === "by-customer"
      ? groups.reduce((a, g) => a + g.totalCreditCents, 0)
      : credits.reduce((a, c) => a + c.totalCents, 0);
  const totalPendiente =
    grouping === "by-customer"
      ? groups.reduce((a, g) => a + g.pendingCents, 0)
      : credits.reduce((a, c) => a + c.pendingCents, 0);
  const vencidos =
    grouping === "by-customer"
      ? groups.filter(groupOverdue).length
      : credits.filter((c) => c.overdue).length;

  // Cambiar agrupacion, estatus o busqueda vuelve a la pagina 1
  const changeGrouping = (g: Grouping) => {
    setGrouping(g);
    setPage(1);
  };

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };
  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  // Columnas de la tabla agrupada: una fila por CLIENTE.
  const groupColumns: DataTableColumn<CreditByCustomer>[] = [
    {
      key: "customer",
      header: "Cliente",
      render: (g) => (
        <div>
          <p className="font-medium">{g.customerName ?? "Sin nombre"}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {g.customerPhone ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "orders",
      header: "Pedidos",
      render: (g) => (
        <div>
          <p className="font-medium">{g.credits.length} pedido(s)</p>
          <p className="max-w-40 truncate text-xs text-slate-500 dark:text-slate-400">
            {g.credits.map((c) => c.folio ?? "—").join(", ")}
          </p>
        </div>
      ),
    },
    {
      key: "total",
      header: "Crédito total",
      align: "right",
      render: (g) => (
        <span className="font-semibold">{formatMoney(g.totalCreditCents)}</span>
      ),
    },
    {
      key: "paid",
      header: "Saldado",
      align: "right",
      render: (g) => (
        <span className="font-semibold text-green-700 dark:text-green-400">
          {formatMoney(g.paidCents)}
        </span>
      ),
    },
    {
      key: "pending",
      header: "Pendiente",
      align: "right",
      render: (g) => (
        <span className="font-semibold text-amber-700 dark:text-amber-400">
          {formatMoney(g.pendingCents)}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Pagado",
      align: "right",
      render: (g) => (
        <span className="font-medium">
          {paidPercent(g.totalCreditCents, g.paidCents)}%
        </span>
      ),
    },
    {
      key: "nextDue",
      header: "Próximo cobro",
      render: (g) => formatDate(groupNextDueDate(g)),
    },
    {
      key: "status",
      header: "Estatus",
      render: (g) =>
        groupOverdue(g) ? (
          <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
            VENCIDO
          </span>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Al corriente
          </span>
        ),
    },
    {
      key: "actions",
      header: "Acciones",
      render: (g) => (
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
              items: g.credits.map((c) => ({
                id: `${c.id}-opt`,
                label: `Plan de ${c.folio}`,
                description: `Ver plan semanal de orden ${c.folio}`,
                icon: CreditCardIcon,
                isDisabled: false,
                onSelect: () => {
                  setDetailCreditId(c.id);
                },
              })),
            },
          ]}
        />
      ),
    },
  ];

  // Columnas de la tabla individual: una fila por CRÉDITO (pedido).
  const creditColumns: DataTableColumn<Credit>[] = [
    {
      key: "folio",
      header: "Folio",
      render: (c) => <span className="font-medium">{c.folio ?? "—"}</span>,
    },
    {
      key: "customer",
      header: "Cliente",
      render: (c) => (
        <div>
          <p className="font-medium">{c.customerName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {c.customerPhone}
          </p>
        </div>
      ),
    },
    {
      key: "total",
      header: "Crédito total",
      align: "right",
      render: (c) => (
        <span className="font-semibold">{formatMoney(c.totalCents)}</span>
      ),
    },
    {
      key: "paid",
      header: "Saldado",
      align: "right",
      render: (c) => (
        <span className="font-semibold text-green-700 dark:text-green-400">
          {formatMoney(c.paidCents)}
        </span>
      ),
    },
    {
      key: "pending",
      header: "Pendiente",
      align: "right",
      render: (c) => (
        <span className="font-semibold text-amber-700 dark:text-amber-400">
          {formatMoney(c.pendingCents)}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Pagado",
      align: "right",
      render: (c) => (
        <span className="font-medium">
          {paidPercent(c.totalCents, c.paidCents)}%
        </span>
      ),
    },
    {
      key: "nextDue",
      header: "Próximo cobro",
      render: (c) => formatDate(c.nextDueDate),
    },
    {
      key: "status",
      header: "Estatus",
      render: (c) =>
        c.overdue ? (
          <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
            VENCIDO
          </span>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Al corriente
          </span>
        ),
    },
    {
      key: "actions",
      header: "Acciones",
      render: (c) => (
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
                  id: `${c.id}-opt`,
                  label: "Ver plan semanal",
                  description: "Ver plan de pagos semanales",
                  icon: CreditCardIcon,
                  isDisabled: false,
                  onSelect: () => {
                    setDetailCreditId(c.id);
                  },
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
          title="Créditos"
          subtitle="Clientes con crédito pendiente. Cada cliente paga su saldo en abonos semanales."
          kpis={[
            {
              label:
                grouping === "by-customer"
                  ? "Clientes con crédito"
                  : "Créditos",
              value: activeQuery.data ? String(total) : "—",
              icon: Users,
              tone: "default",
            },
            {
              label: "Total en créditos",
              value: activeQuery.data ? formatMoney(totalEnCreditos) : "—",
              icon: CreditCard,
              tone: "cyan",
            },
            {
              label: "Pendiente por cobrar",
              value: activeQuery.data ? formatMoney(totalPendiente) : "—",
              icon: Wallet,
              tone: "amber",
            },
            {
              label:
                grouping === "by-customer"
                  ? "Clientes vencidos"
                  : "Créditos vencidos",
              value: activeQuery.data ? String(vencidos) : "—",
              icon: AlertTriangle,
              tone: "magenta",
            },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Buscar cliente por nombre o teléfono..."
            value={search}
            onChange={(e) => {
              changeSearch(e.target.value);
            }}
            className="min-w-64 flex-1"
          />
          <Select.Root
            aria-label="Filtrar por estatus"
            placeholder="Todos"
            selectedKey={status === "" ? "ALL" : status}
            onSelectionChange={(key) => {
              changeStatus(key === "ALL" ? "" : ((key as string) ?? ""));
            }}
            className="w-48"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {/* Un solo map: un SelectItem estatico + un map devolvia Element[]
                y HeroUI lo rechazaba como hijo del Select. */}
                {[
                  { value: "ALL", label: "Todos los estatus" },
                  ...Object.entries(CREDIT_STATUS_LABELS).map(
                    ([value, label]) => ({
                      value,
                      label,
                    }),
                  ),
                ].map((opt) => (
                  <ListBox.Item
                    key={opt.value}
                    id={opt.value}
                    textValue={opt.label}
                  >
                    {opt.label}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select.Root>
        </div>

        {/* Toggles: agrupación (por cliente / individual) y vista (tarjetas / tabla). */}
        <div className="flex flex-wrap gap-4 justify-between lg:justify-end">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Agrupación:
            </span>
            <div className="flex gap-1">
              {grouping === "by-customer" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => changeGrouping("individual")}
                >
                  <CreditCard size={16} /> Individual
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => changeGrouping("by-customer")}
                >
                  <Users size={16} /> Por cliente
                </Button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Vista:
            </span>
            <div className="flex gap-1">
              {view === "grid" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => setView("table")}
                >
                  <Table size={16} /> Tabla
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => setView("grid")}
                >
                  <LayoutGrid size={16} /> Tarjetas
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Vista TABLA: una fila por cliente o por crédito, según la agrupación.
            Dos DataTable separados (no uno con ternarios): el genérico infiere
            el tipo de fila de las columnas y mezclarlos no compila. */}
        {view === "table" && grouping === "by-customer" && (
          <DataTable
            columns={groupColumns}
            data={groups}
            getRowKey={(g) => g.customerId}
            isLoading={isLoading}
            isError={isError}
            errorMessage="No se pudieron cargar los créditos."
            emptyTitle="No hay créditos con esos filtros"
            emptyDescription="Prueba con otro estatus o sin búsqueda por cliente."
            pagination={{
              page,
              totalPages,
              total,
              label: "clientes",
              onPageChange: setPage,
            }}
          />
        )}
        {view === "table" && grouping === "individual" && (
          <DataTable
            columns={creditColumns}
            data={credits}
            getRowKey={(c) => c.id}
            isLoading={isLoading}
            isError={isError}
            errorMessage="No se pudieron cargar los créditos."
            emptyTitle="No hay créditos con esos filtros"
            emptyDescription="Prueba con otro estatus o sin búsqueda por cliente."
            pagination={{
              page,
              totalPages,
              total,
              label: "créditos",
              onPageChange: setPage,
            }}
          />
        )}

        {/* Vista TARJETAS: esqueleto de carga (imita las tarjetas, 3 columnas). */}
        {view === "grid" && isLoading && (
          <div
            className="grid gap-3 lg:grid-cols-2"
            aria-label="Cargando créditos"
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="h-8 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-8 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-8 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="mt-3 h-8 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        )}
        {view === "grid" && isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudieron cargar los créditos.
          </p>
        )}
        {view === "grid" &&
          !isLoading &&
          !isError &&
          groups.length === 0 &&
          credits.length === 0 && (
            <EmptyState
              icon={CreditCard}
              title="No hay créditos con esos filtros"
              description="Prueba con otro estatus o sin búsqueda por cliente."
            />
          )}

        {/* Vista TARJETAS, agrupada por cliente. */}
        {view === "grid" &&
          !isLoading &&
          !isError &&
          grouping === "by-customer" &&
          groups.length > 0 && (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="show"
              className="grid gap-3 lg:grid-cols-3 md:grid-cols-2"
            >
              {groups.map((g) => {
                const pct: number = paidPercent(
                  g.totalCreditCents,
                  g.paidCents,
                );
                const overdue = groupOverdue(g);
                return (
                  <motion.div key={g.customerId} variants={fadeUpItem}>
                    <div className="h-full shadow-sm border rounded-xl bg-white dark:bg-zinc-900">
                      <div className="flex flex-col gap-2 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold dark:text-slate-200 text-zinc-900">
                              {g.customerName ?? "Sin nombre"}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-300">
                              {g.customerPhone ?? "—"}
                            </p>
                          </div>
                          <div className="flex">
                            {overdue && (
                              <span className="rounded-full bg-red-100 px-1 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
                                VENCIDO
                              </span>
                            )}
                            <ActionMenu
                              trigger={
                                <Button
                                  size="sm"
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
                                  items: g.credits.map((c) => ({
                                    id: `${c.id}-opt`,
                                    label: `Plan de ${c.folio}`,
                                    description: `Ver plan semanal de orden ${c.folio}`,
                                    icon: CreditCardIcon,
                                    isDisabled: false,
                                    onSelect: () => {
                                      setDetailCreditId(c.id);
                                    },
                                  })),
                                },
                              ]}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-300">
                              Crédito total
                            </p>
                            <p className="font-semibold dark:text-slate-200 text-zinc-900">
                              {formatMoney(g.totalCreditCents)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs dark:text-slate-200 text-zinc-900">
                              Saldado
                            </p>
                            <p className="font-semibold text-green-700 dark:text-green-400">
                              {formatMoney(g.paidCents)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs  dark:text-slate-200 text-zinc-900">
                              Pendiente
                            </p>
                            <p className="font-semibold text-amber-700 dark:text-amber-400">
                              {formatMoney(g.pendingCents)}
                            </p>
                          </div>
                        </div>
                        <ProgressBar
                          value={pct}
                          color={overdue ? "danger" : "success"}
                          aria-label="Progreso del crédito"
                        />
                        <p className="text-xs text-zinc-500 dark:text-slate-300">
                          {pct}% pagado • Próximo cobro:{" "}
                          {formatDate(groupNextDueDate(g))} • {g.credits.length}{" "}
                          pedido(s) a crédito
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onPress={() => setDetailCreditId(g.credits[0].id)}
                          >
                            Ver plan semanal
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

        {/* Vista TARJETAS, individual: una tarjeta por crédito (pedido). */}
        {view === "grid" &&
          !isLoading &&
          !isError &&
          grouping === "individual" &&
          credits.length > 0 && (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="show"
              className="grid gap-3 lg:grid-cols-3 md:grid-cols-2"
            >
              {credits.map((c) => {
                const pct = paidPercent(c.totalCents, c.paidCents);
                return (
                  <motion.div key={c.id} variants={fadeUpItem}>
                    <div className="h-full shadow-sm bg-white dark:bg-zinc-900 border rounded-xl">
                      <div className="flex flex-col gap-2 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold dark:text-slate-200 text-zinc-900">
                              {c.folio ?? "Sin folio"}
                            </p>
                            <p className="text-sm dark:text-slate-200 text-zinc-900">
                              {c.customerName} • {c.customerPhone}
                            </p>
                          </div>
                          <div className="flex items-center">
                            {c.overdue && (
                              <span className="rounded-full h-6 bg-red-100 px-2 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
                                VENCIDO
                              </span>
                            )}
                            <ActionMenu
                              trigger={
                                <Button
                                  size="sm"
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
                                      id: `${c.id}-opt`,
                                      label: `Plan de ${c.folio}`,
                                      description: `Ver plan semanal de orden ${c.folio}`,
                                      icon: CreditCardIcon,
                                      isDisabled: false,
                                      onSelect: () => {
                                        setDetailCreditId(c.id);
                                      },
                                    },
                                  ],
                                },
                              ]}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-xs dark:text-slate-200 text-zinc-900">
                              Crédito total
                            </p>
                            <p className="font-semibold dark:text-slate-200 text-zinc-900">
                              {formatMoney(c.totalCents)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs dark:text-slate-200 text-zinc-900">
                              Saldado
                            </p>
                            <p className="font-semibold text-green-700 dark:text-green-400">
                              {formatMoney(c.paidCents)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs dark:text-slate-200 text-zinc-900">
                              Pendiente
                            </p>
                            <p className="font-semibold text-amber-700 dark:text-amber-400">
                              {formatMoney(c.pendingCents)}
                            </p>
                          </div>
                        </div>
                        <ProgressBar
                          aria-label="Progreso del credito"
                          className="w-full"
                          color={c.overdue ? "danger" : "success"}
                          value={pct}
                        >
                          {/* <Label>Loading</Label> */}
                          <Label>Progreso del crédito</Label>
                          <ProgressBar.Output className="dark:text-slate-300 text-zinc-800" />
                          <ProgressBar.Track>
                            <ProgressBar.Fill />
                          </ProgressBar.Track>
                        </ProgressBar>
                        <p className="text-xs dark:text-slate-200 text-zinc-900">
                          {pct}% pagado • Próximo cobro:{" "}
                          {formatDate(c.nextDueDate)}
                        </p>
                        <div className="flex gap-2"></div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

        {/* Paginador del grid (la tabla trae el suyo dentro del DataTable). */}
        {view === "grid" && !isLoading && !isError && totalPages > 1 && (
          <div className="flex items-center justify-center gap-3">
            <Button isDisabled={page <= 1} onPress={() => setPage(page - 1)}>
              Anterior
            </Button>
            <span className="text-sm text-slate-600 dark:text-zinc-300">
              Página {page} de {totalPages} ({total}{" "}
              {grouping === "by-customer" ? "clientes" : "créditos"})
            </span>
            <Button
              isDisabled={page >= totalPages}
              onPress={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </div>
        )}
      </div>
      {detailCreditId && (
        <CreditDetailDialog
          creditId={detailCreditId}
          onClose={() => setDetailCreditId(null)}
        />
      )}
    </PageTransition>
  );
};
