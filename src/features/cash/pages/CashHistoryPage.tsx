import { useState } from "react";
import {
  CASH_CLOSING_LABELS,
  emptyCashStats,
  type CashClosingType,
  type CashSession,
} from "../types";
import {
  daysAgoInputDate,
  formatDateTime,
  formatMoney,
  todayInputDate,
} from "../../../lib/format";
import { useCashSessions, useCashStats } from "../queries";
import {
  DataTable,
  type DataTableColumn,
} from "../../../components/ui/DataTable";
import {
  Input,
  Label,
  TextField,
  Select,
  ListBox,
  Button,
} from "@heroui/react";
import { CashStatsKpis } from "../components/CashStatsKpis";
import { DollarSign, EllipsisVertical, Eye } from "lucide-react";
import { CashSessionDetailDialog } from "../components/CashSessionDetailDialog";
import { PageHeader } from "../../../components/ui/PageHeader";
import { PageTransition } from "../../../components/PageTransition";
import { ActionMenu } from "../../../components/ui/ActionMenu";

type ClosingFilter = "ALL" | CashClosingType;

const CLOSING_OPTIONS: { value: ClosingFilter; label: string }[] = [
  { value: "ALL", label: "Todos los tipos" },
  { value: "DIARIO", label: "Diario" },
  //   { value: "SEMANAL", label: "Semanal" },
  //   { value: "MENSUAL", label: "Mensual" },
];

const PAGE_SIZE = 10;

export const CashHistoryPage = () => {
  const [from, setFrom] = useState(daysAgoInputDate(30));
  const [to, setTo] = useState(todayInputDate());
  const [closingType, setClosingType] = useState<ClosingFilter>("ALL");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);

  // 'ALL' ? sin filtro al backend no se le manda closingType
  const closingParam = closingType === "ALL" ? undefined : closingType;

  // KPIS del periodo filtrado (useCashStats, pide hasta 100 sesiones  y agrega)
  const statsQuery = useCashStats(from, to, closingParam);
  // Tabla paginada del mismo periodo
  const sessionsQuery = useCashSessions(
    from,
    to,
    closingParam,
    page,
    PAGE_SIZE,
  );
  const sessionsPage = sessionsQuery.data;

  const applyFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const columns: DataTableColumn<CashSession>[] = [
    {
      key: "openedAt",
      header: "Apertura",
      render: (row) => formatDateTime(row.openedAt),
    },
    {
      key: "closedAt",
      header: "Cierre",
      render: (row) => formatDateTime(row.closedAt),
    },
    {
      key: "closingType",
      header: "Tipo",
      render: (row) =>
        row.closingType ? CASH_CLOSING_LABELS[row.closingType] : "—",
    },
    {
      key: "openingCents",
      header: "Apertura",
      align: "right",
      render: (row) => formatMoney(row.openingCents),
    },
    {
      key: "expectedCents",
      header: "Esperado",
      align: "right",
      render: (row) => formatMoney(row.expectedCents),
    },
    {
      key: "countedCents",
      header: "Contado",
      align: "right",
      render: (row) => formatMoney(row.countedCents ?? 0),
    },
    {
      key: "differenceCents",
      header: "Diferencia",
      align: "right",
      render: (row) => {
        const diff = row.differenceCents ?? 0;
        return (
          <span
            className={
              diff > 0
                ? "font-semibold text-green-700 dark:text-green-400"
                : diff < 0
                  ? "font-semibold text-red-700 dark:text-red-400"
                  : "font-semibold"
            }
          >
            {formatMoney(diff)}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Acciones",
      align: "center",
      render: (row) => (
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
                  id: `${row.id}-opt`,
                  label: "Ver detalle",
                  description: "Ver detalles de sesión",
                  icon: DollarSign,
                  isDisabled: false,
                  onSelect: () => {
                    setDetailId(row.id);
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
          title="Historial de caja"
          subtitle="Sesiones cerradas y estadísticas del periodo."
          kpis={[]}
        />

        {/* Filtros del periodo */}
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField
            name="from"
            value={from}
            onChange={(value) => applyFilter(() => setFrom(value))}
            className="flex flex-col gap-1.5"
          >
            <Label className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              Desde
            </Label>
            <Input type="date" />
          </TextField>
          <TextField
            name="to"
            value={to}
            onChange={(value) => applyFilter(() => setTo(value))}
            className="flex flex-col gap-1.5"
          >
            <Label className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              Hasta
            </Label>
            <Input type="date" />
          </TextField>
          <Select.Root
            name="closingType"
            selectedKey={closingType}
            onSelectionChange={(key) =>
              applyFilter(() => setClosingType(key as ClosingFilter))
            }
            fullWidth
            className="flex flex-col gap-1.5"
          >
            <Label className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              Tipo de cierre
            </Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {CLOSING_OPTIONS.map((opt) => (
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

        {/* KPIs del periodo: el mismo componente que usará el dashboard. */}
        {statsQuery.isLoading ? (
          <div
            className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
            aria-label="Cargando estadísticas"
          />
        ) : statsQuery.isError ? (
          <p className="text-sm text-red-600">
            No se pudieron cargar las estadísticas.
          </p>
        ) : (
          <CashStatsKpis stats={statsQuery.data ?? emptyCashStats()} />
        )}

        {/* Tabla de sesiones cerradas. */}
        <DataTable
          columns={columns}
          data={sessionsPage?.data ?? []}
          getRowKey={(row) => row.id}
          ariaLabel="Historial de sesiones de caja"
          isLoading={sessionsQuery.isLoading}
          isError={sessionsQuery.isError}
          errorMessage="No se pudo cargar el historial de caja."
          emptyTitle="Sin sesiones en este periodo"
          emptyDescription="Ajusta las fechas o el tipo de cierre para ver otras sesiones."
          pagination={
            sessionsPage
              ? {
                  page: sessionsPage.page,
                  totalPages: sessionsPage.totalPages,
                  total: sessionsPage.total,
                  label: "sesiones",
                  onPageChange: setPage,
                }
              : undefined
          }
        />

        <CashSessionDetailDialog
          isOpen={detailId !== null}
          onOpenChange={(open) => {
            if (!open) setDetailId(null);
          }}
          sessionId={detailId}
        />
      </div>
    </PageTransition>
  );
};
