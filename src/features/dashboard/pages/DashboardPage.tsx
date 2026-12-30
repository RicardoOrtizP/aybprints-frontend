import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { PageTransition } from "../../../components/PageTransition";
import {
  daysAgoInputDate,
  formatMoney,
  todayInputDate,
} from "../../../lib/format";
import { PageHeader } from "../../../components/ui/PageHeader";
import {
  Button,
  Card,
  Input,
  Tooltip as HTooltip,
  Label,
  TextField,
} from "@heroui/react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  AlarmClock,
  Banknote,
  Clock,
  CreditCard,
  PackageCheck,
  Receipt,
  ShoppingBag,
  UserPlus,
  Wallet,
  type LucideIcon,
  HandCoins,
  Info,
  Coins,
} from "lucide-react";
import { useDashboardStats } from "../queries";
import { useItemsRanking } from "../../orders/queries";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ORDER_STATUS_LABELS, type OrderStatus } from "../../orders/types";
import type {
  CollectedByMethodCents,
  PendingByStatus,
  RefundsByMethodCents,
} from "../types";
import { PENDING_STATUSES, toSafeNumber } from "../normalize";
import {
  buildRevenueChartData,
  buildRevenueTooltipLines,
  COLLECTED_METHODS,
  REVENUE_CHART_SERIES,
  REVENUE_CHART_TEXT_CLASS,
  type RevenueChartRow,
} from "../chart-data";
import { RefundBreakdownLine } from "../components/RefundBreakdownLine";
import { PageLoader } from "../../../components/ui/PageLoader";

// Colores hex por estatus para la dona (los de las columnas del Kanban,
// en versión sólida).
const STATUS_PIE_COLORS: Record<string, string> = {
  PENDIENTE: "#F59E0B",
  EN_DISENO: "#8B5CF6",
  CORTE_IMPRESION: "#3B82F6",
  ARMADO: "#F97316",
  LISTO_PARA_ENTREGA: "#22C55E",
  ENTREGADO: "#10B981",
  CANCELADO: "#94A3B8",
};

const RANK_CLASSES: Record<number, string> = {
  1: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  2: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  3: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const [from, setFrom] = useState(daysAgoInputDate(29));
  const [to, setTo] = useState(todayInputDate());
  const statsQuery = useDashboardStats({ from, to });
  const rankingQuery = useItemsRanking(from, to, 5, true);
  const stats = statsQuery.data ?? null;
  // const kpis = stats?.kpis ?? null;

  const { data, isLoading, isError } = useDashboardStats({ from, to });
  const kpis = data?.kpis;

  // kpis = indicadores: puede venir nulo mientras carga o si el
  // backend responde sin ellos; nunca se lee directo sin revisar.

  const topItems = rankingQuery.data ?? [];
  const maxTopQuantity = Math.max(1, ...topItems.map((r) => r.quantity));

  const setRange = (days: number) => {
    setFrom(daysAgoInputDate(days - 1));
    setTo(todayInputDate());
  };

  // collectedByMethod = cobradoPorMétodo: si el backend aún no manda el
  // desglose (versión anterior), se usan ceros en vez de tronar la página.
  const collectedByMethod = kpis?.collectedByMethodCents ?? {
    EFECTIVO: 0,
    TRANSFERENCIA: 0,
    DEPOSITO: 0,
  };

  const refundsByMethod: RefundsByMethodCents = {
    EFECTIVO: Math.max(0, toSafeNumber(kpis?.refundsByMethodCents?.EFECTIVO)),
    TRANSFERENCIA: Math.max(
      0,
      toSafeNumber(kpis?.refundsByMethodCents?.TRANSFERENCIA),
    ),
    DEPOSITO: Math.max(0, toSafeNumber(kpis?.refundsByMethodCents?.DEPOSITO)),
  };

  // Si la fecha inicial pasa de la final, la final se mueve con ella (y al revés) el rango nunca queda invertido
  const handleFromChange = (value: string) => {
    setFrom(value);
    if (value > to) setTo(value);
  };
  const handleToChange = (value: string) => {
    setTo(value);
    if (value < from) setFrom(value);
  };

  if (isLoading)
    return (
      <PageLoader
        title="Cargando dashboard"
        description="Obteniendo información."
      />
    );
  // <p>Cargando dashboard…</p>; // tu loader actual
  // if (isError || !kpis) return <p>No se pudo cargar el dashboard.</p>;

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Dashboard"
          subtitle="Así va el taller en el periodo elegido."
          kpis={[]}
        />

        {/* Filtros del periodo. */}
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            name="from"
            value={from}
            onChange={handleFromChange}
            className="flex w-44 flex-col gap-1.5"
          >
            <Label>Desde</Label>
            <Input type="date" />
          </TextField>
          <TextField
            name="to"
            value={to}
            onChange={handleToChange}
            className="flex w-44 flex-col gap-1.5"
          >
            <Label>Hasta</Label>
            <Input type="date" />
          </TextField>
          <Button variant="secondary" size="sm" onPress={() => setRange(1)}>
            Hoy
          </Button>
          <Button variant="secondary" size="sm" onPress={() => setRange(7)}>
            7 días
          </Button>
          <Button variant="secondary" size="sm" onPress={() => setRange(30)}>
            30 días
          </Button>
        </div>

        {statsQuery.isLoading && (
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            aria-label="Cargando dashboard"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        )}
        {/* {statsQuery.isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudo cargar el dashboard. Si tu usuario es USER, pide a un
            administrador que te dé permiso de lectura de pedidos.
          </p>
        )} */}
        {isError && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
            El rango de fechas no es válido; se muestran los datos anteriores.
          </p>
        )}
        {stats && kpis && (
          <>
            {/* KPIs (rediseño 2026-12-20). En pantalla grande son tres
                filas de 4: pedidos + efectivo aparte + cobrado ancho;
                ticket + entregados + pendientes ancho; y créditos,
                caja y saldo por cobrar. */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Pedidos en el periodo"
                value={String(kpis.ordersCount)}
                icon={ShoppingBag}
                gradient="from-blue-500 to-sky-400"
                description="Pedidos creados dentro del periodo elegido, sin contar los cancelados."
              />
              {/* Efectivo recibido APARTE: es el mismo monto verde del
                  desglose de Cobrado, destacado en su propia tarjeta
                  para verlo de un vistazo (pedido de Richard). */}
              <KpiCard
                label="Efectivo recibido"
                value={formatMoney(collectedByMethod.EFECTIVO)}
                icon={Banknote}
                gradient="from-emerald-600 to-green-400"
                description="Solo el efectivo cobrado dentro del periodo, ya neto de reembolsos. Es el mismo monto verde del desglose de Cobrado en el periodo, mostrado aparte para verlo de un vistazo; no incluye transferencias ni depósitos. Si hubo reembolsos en efectivo, la línea chica bajo el monto dice cuánto entró en bruto y cuánto se devolvió."
              >
                <RefundBreakdownLine
                  netCents={collectedByMethod.EFECTIVO}
                  refundCents={refundsByMethod.EFECTIVO}
                  dataRefundLine="kpi-efectivo"
                  className="text-white/85"
                />
              </KpiCard>
              <KpiCard
                label="Cobrado en el periodo"
                value={formatMoney(kpis.collectedCents)}
                icon={HandCoins}
                variant="surface"
                className="sm:col-span-2"
                description="Dinero que realmente entró en el periodo: efectivo en caja, transferencias, depósitos y anticipos, ya neto de reembolsos. El desglose separa cada método con su color y la suma de los tres es el total cobrado. Si un método tuvo reembolsos, su línea chica dice cuánto entró en bruto y cuánto se devolvió por ese método. No cuenta lo vendido que aún no se cobra."
              >
                <CollectedByMethodBreakdown
                  collectedByMethodCents={collectedByMethod}
                  refundsByMethodCents={refundsByMethod}
                />
              </KpiCard>
              <KpiCard
                label="Ticket promedio"
                value={formatMoney(kpis.averageTicketCents)}
                icon={Receipt}
                gradient="from-violet-500 to-purple-400"
                description="Ingresos del periodo (total de los pedidos creados, sin cancelados) divididos entre los pedidos del periodo."
              />
              <KpiCard
                label="Entregados"
                value={String(kpis.deliveredCount)}
                icon={PackageCheck}
                gradient="from-emerald-500 to-teal-400"
                description="Pedidos entregados dentro del periodo, según su fecha de entrega."
              />
              <KpiCard
                label="Pendientes por estatus"
                badge="hoy"
                value={String(kpis.pendingCount)}
                icon={Clock}
                variant="surface"
                className="sm:col-span-2"
                description="Foto de hoy: pedidos activos en este momento separados por estatus (pendiente, diseño, corte, armado o listo para entrega). No depende del periodo elegido."
              >
                <PendingByStatusBreakdown
                  pendingByStatus={stats.pendingByStatus}
                />
              </KpiCard>
              <KpiCard
                label="Créditos pendientes"
                value={formatMoney(kpis.pendingCreditCents)}
                icon={CreditCard}
                gradient="from-orange-500 to-amber-400"
                description="Saldo pendiente de todos los créditos que aún no están saldados. No depende del periodo elegido."
              />
              <KpiCard
                label="Créditos vencidos"
                value={String(kpis.overdueCreditsCount)}
                icon={AlarmClock}
                gradient="from-red-500 to-rose-400"
                description="Créditos con saldo pendiente cuya fecha de vencimiento ya pasó."
              />
              <KpiCard
                label="Caja esperada"
                value={
                  kpis.cashExpectedCents === null
                    ? "Sin caja abierta"
                    : formatMoney(kpis.cashExpectedCents)
                }
                icon={Wallet}
                gradient="from-teal-600 to-cyan-500"
                description="Efectivo que debería haber en la caja abierta: apertura + ingresos en efectivo − gastos en efectivo. Si no hay caja abierta, muestra 'Sin caja abierta'."
              />
              <KpiCard
                label="Saldo por cobrar"
                value={formatMoney(kpis.receivableCents)}
                icon={Coins}
                gradient="from-[#FF2E7E] to-[#FF5C9E]"
                description="Saldo total que todavía falta por cobrar al día de hoy. No depende del periodo elegido."
              />
            </div>

            {/* Gráficas. */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="border rounded-xl bg-white dark:bg-zinc-900 p-3">
                <div>
                  {/* Título y descripción con el color de texto por
                      tema que pidió Richard: zinc-900 en claro y
                      slate-200 en oscuro. */}
                  <div
                    className={`font-bold text-zinc-800 dark:text-slate-200 ${REVENUE_CHART_TEXT_CLASS}`}
                  >
                    Ingresos por día
                  </div>
                  <div
                    className={`text-zinc-900 dark:text-slate-400 text-sm mb-2 ${REVENUE_CHART_TEXT_CLASS}`}
                  >
                    <strong>Línea gris: </strong>total de órdenes creadas cada
                    día.
                    <br />
                    <strong>Líneas de colores: </strong>lo cobrado ese día por
                    método (efectivo, transferencia y depósito). Si una línea
                    baja de cero, ese día se devolvió más de lo que entró por
                    ese método.
                  </div>
                </div>
                <div>
                  {/* El contenedor lleva el color de texto por tema:
                      los ejes de Recharts lo heredan con
                      fill: 'currentColor' en sus ticks y la leyenda
                      con el span de su formatter, así ejes y leyenda
                      quedan zinc-900 en claro y slate-200 en oscuro
                      sin leer el tema desde JavaScript. */}
                  <div className={`h-64 w-full ${REVENUE_CHART_TEXT_CLASS}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      {/* 4 líneas, un punto por día: el total de
                          órdenes gris y más grueso (strokeWidth 4) y
                          cada método con su color (strokeWidth 2.5),
                          según REVENUE_CHART_SERIES. Cada método se
                          pinta con su valor real con signo, sin
                          apilar: lo negativo baja de cero y no
                          arrastra a los demás métodos. */}
                      <LineChart
                        data={buildRevenueChartData(stats.revenueByDay)}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="currentColor"
                          strokeOpacity={0.15}
                        />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(d: string) => d.slice(5)}
                          tick={{ fill: "currentColor", fontSize: 12 }}
                          axisLine={{
                            stroke: "currentColor",
                            strokeOpacity: 0.3,
                          }}
                          tickLine={{
                            stroke: "currentColor",
                            strokeOpacity: 0.3,
                          }}
                        />
                        <YAxis
                          tickFormatter={(v: number) =>
                            `$${Math.round(v / 100)}`
                          }
                          tick={{ fill: "currentColor", fontSize: 12 }}
                          axisLine={{
                            stroke: "currentColor",
                            strokeOpacity: 0.3,
                          }}
                          tickLine={{
                            stroke: "currentColor",
                            strokeOpacity: 0.3,
                          }}
                        />
                        <Tooltip
                          content={<RevenueDayTooltip />}
                          cursor={{ stroke: "#94A3B8", strokeDasharray: "3 3" }}
                        />
                        {/* El formatter envuelve cada nombre en un
                            span con el color de texto por tema:
                            Recharts pinta el texto de la leyenda con
                            el color de su línea y así queda zinc-900
                            en claro y slate-200 en oscuro. Una línea
                            por método: 4 entradas, sin duplicados. */}
                        <Legend
                          formatter={(value: string) => (
                            <span className={REVENUE_CHART_TEXT_CLASS}>
                              {value}
                            </span>
                          )}
                        />
                        {/* Línea del cero: separa lo cobrado (arriba)
                            de lo devuelto de más (abajo). */}
                        <ReferenceLine y={0} stroke="#64748B" />
                        {REVENUE_CHART_SERIES.map((series) => (
                          <Line
                            key={series.dataKey}
                            type="monotone"
                            dataKey={series.dataKey}
                            name={series.name}
                            stroke={series.color}
                            strokeWidth={series.strokeWidth}
                            dot={{
                              r: 3,
                              fill: series.color,
                              stroke: series.color,
                            }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="border rounded-xl bg-white dark:bg-zinc-900 p-3">
                <div>
                  <div
                    className={`font-bold text-zinc-800 dark:text-slate-200 ${REVENUE_CHART_TEXT_CLASS}`}
                  >
                    Pedidos por estatus
                  </div>
                  <div
                    className={`text-zinc-900 dark:text-slate-400 text-sm mb-2 ${REVENUE_CHART_TEXT_CLASS}`}
                  >
                    Foto actual del taller, todos los pedidos.
                  </div>
                </div>
                <Card.Content>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.ordersByStatus}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={55}
                          outerRadius={85}
                          isAnimationActive={false}
                        >
                          {stats.ordersByStatus.map((entry) => (
                            <Cell
                              key={entry.status}
                              fill={
                                STATUS_PIE_COLORS[entry.status] ?? "#94A3B8"
                              }
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [
                            `${value} pedido(s)`,
                            ORDER_STATUS_LABELS[name as OrderStatus] ?? name,
                          ]}
                        />
                        <Legend
                          formatter={(value: string) =>
                            ORDER_STATUS_LABELS[value as OrderStatus] ?? value
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </Card.Content>
              </div>
            </div>

            {/* Top de artículos personalizados. */}
            <div className="border rounded-xl p-3 bg-white dark:bg-zinc-900">
              <div>
                <div className="font-bold text-zinc-800 dark:text-slate-200">
                  Lo más pedido
                </div>
                <div className="text-zinc-900 dark:text-slate-400 text-sm mb-2">
                  Artículos personalizados (campo abierto) más solicitados en el
                  periodo.
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {rankingQuery.isLoading && (
                  <p className="text-sm text-muted">
                    Cargando top de artículos…
                  </p>
                )}
                {!rankingQuery.isLoading && topItems.length === 0 && (
                  <p className="text-sm text-muted">
                    No hay artículos personalizados en este periodo.
                  </p>
                )}
                {topItems.map((r, i) => (
                  <div key={r.name}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${RANK_CLASSES[i + 1] ?? "bg-slate-100 text-zinc-900 dark:bg-slate-800 dark:text-slate-200"}`}
                        >
                          {i + 1}
                        </span>
                        <span className="text-zinc-900 dark:text-slate-200">
                          {r.name}
                        </span>
                      </p>
                      <p className="text-sm text-zinc-800 dark:text-slate-200">
                        {r.quantity} uds. • {r.ordersCount} orden(es) •{" "}
                        {formatMoney(r.subtotalCents)}
                      </p>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-600/80 dark:bg-blue-800/80"
                        style={{
                          width: `${Math.round((r.quantity / maxTopQuantity) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => navigate("/imprenta/ranking")}
                  >
                    Ver ranking completo
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
};

// SplitText = texto que aparece letra por letra al montar la tarjeta:
// cada letra es un motion.span con un pequeño retraso escalonado
// (0.03 s por letra). El `key={text}` hace que el efecto se repita
// cuando cambia el valor (por ejemplo al cambiar el periodo).
function SplitText({ text, className }: { text: string; className?: string }) {
  return (
    <span key={text} className={className} aria-label={text}>
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          aria-hidden
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.15 + i * 0.03,
            duration: 0.35,
            ease: "easeOut",
          }}
          className="inline-block"
        >
          {char === " " ? " " : char}
        </motion.span>
      ))}
    </span>
  );
}

// CollectedByMethodBreakdown = desgloseCobradoPorMetodo: los tres
// valores del KPI Cobrado, cada uno con el color de su método
// (efectivo verde, transferencia naranja, depósito púrpura, los mismos
// de la gráfica). La suma de los tres es el total de la tarjeta.
function CollectedByMethodBreakdown({
  collectedByMethodCents,
  refundsByMethodCents,
}: {
  collectedByMethodCents: CollectedByMethodCents;
  refundsByMethodCents: RefundsByMethodCents;
}) {
  return (
    <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
      {COLLECTED_METHODS.map((method) => (
        <li
          key={method.key}
          data-method={method.key}
          className="flex items-baseline gap-1.5 text-sm"
        >
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 shrink-0 translate-y-px rounded-full"
            style={{ backgroundColor: method.color }}
          />
          <span className="text-slate-500 dark:text-slate-400">
            {method.label}
          </span>
          <span className="font-bold" style={{ color: method.color }}>
            {formatMoney(collectedByMethodCents[method.key])}
          </span>
        </li>
      ))}
    </ul>
  );
}

// PendingByStatusBreakdown = desglosePendientesPorEstatus: mini
// desglose de la foto de HOY, un renglón por estatus activo con su
// conteo. El total de la tarjeta es la suma de estos conteos.
function PendingByStatusBreakdown({
  pendingByStatus,
}: {
  pendingByStatus: PendingByStatus;
}) {
  return (
    <ul className="mt-1 grid grid-cols-2 gap-x-5 gap-y-1 lg:grid-cols-3">
      {PENDING_STATUSES.map((status) => (
        <li
          key={status}
          data-status={status}
          className="flex items-baseline justify-between gap-2 text-sm"
        >
          <span className="text-slate-500 dark:text-slate-400">
            {ORDER_STATUS_LABELS[status]}
          </span>
          <span className="font-bold">{pendingByStatus[status]}</span>
        </li>
      ))}
    </ul>
  );
}

// RevenueDayTooltip = tooltipDiaIngresos: tooltip en español de la
// gráfica Ingresos por día. Recharts le pasa el renglón del día en
// payload[0].payload; las líneas (total gris, métodos con su color y
// total cobrado, montos formateados) las arma buildRevenueTooltipLines.
function RevenueDayTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: RevenueChartRow }>;
  label?: string;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-1 font-semibold">Día {label ?? row.date}</p>
      <ul className="flex flex-col gap-0.5">
        {buildRevenueTooltipLines(row).map((line) => (
          <li
            key={line.label}
            className="flex items-baseline justify-between gap-4"
          >
            <span className="flex items-baseline gap-1.5 text-slate-500 dark:text-slate-400">
              <span
                aria-hidden
                className="inline-block h-2.5 w-2.5 shrink-0 translate-y-px rounded-full"
                style={{ backgroundColor: line.color }}
              />
              {line.label}
            </span>
            <span className="font-bold">{line.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// KpiCard = tarjeta de un KPI. Dos variantes:
//   - gradient (degradado): fondo de color, texto blanco e icono
//     gigante de fondo como marca de agua (blanco al 15%, recortado
//     por el borde, sin interacción).
//   - surface (superficie): fondo claro/oscuro neutro, para las
//     tarjetas anchas con desglose de colores (Cobrado y Pendientes),
//     donde el verde/naranja/púrpura se lee mejor que sobre un
//     degradado.
// El valor aparece con efecto split text. `badge` es una etiqueta
// corta junto al título (por ejemplo "hoy" en Pendientes por estatus)
// y `children` es el desglose opcional bajo el valor. Cada tarjeta
// lleva un botón de información (i): al pasar el cursor (escritorio)
// o al tocarlo (móvil) muestra un tooltip con la descripción del KPI.
// El `overflow-hidden` que recorta la marca de agua vive en un
// contenedor interno y no en la tarjeta, para que el tooltip pueda
// salir de la tarjeta sin recortarse.
function KpiCard({
  label,
  badge,
  value,
  icon: Icon,
  gradient,
  variant = "gradient",
  className = "",
  description,
  children,
}: {
  label: string;
  badge?: string;
  value: string;
  icon: LucideIcon;
  gradient?: string;
  variant?: "gradient" | "surface";
  className?: string;
  description: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isSurface = variant === "surface";
  return (
    <div
      className={`rounded-xl group relative shadow-sm ${
        isSurface
          ? "border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          : `border-0 bg-gradient-to-br text-white ${gradient ?? ""}`
      } ${className}`}
    >
      {/* Marca de agua decorativa: parte del fondo, no es un botón. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <Icon
          className={`absolute -bottom-4 -right-3 size-28 ${
            isSurface ? "text-slate-900/5 dark:text-white/10" : "text-white/15"
          }`}
          strokeWidth={1.5}
        />
      </div>
      <Card.Content className="relative flex flex-col gap-1 p-4">
        <div className="flex items-center justify-between gap-2">
          <p
            className={`flex items-center gap-1.5 text-xs font-medium ${
              isSurface ? "text-slate-500 dark:text-slate-400" : "text-white/80"
            }`}
          >
            {label}
            {badge && (
              <span className="rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                {badge}
              </span>
            )}
          </p>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={`¿Qué significa ${label}?`}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
              }}
              className={`flex h-5 w-5 items-center justify-center rounded-full transition focus-visible:outline-2 ${
                isSurface
                  ? "bg-slate-100 text-slate-500 hover:bg-slate-200 focus-visible:outline-slate-400 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  : "bg-white/20 text-white hover:bg-white/30 focus-visible:outline-white"
              }`}
            >
              <Info size={13} aria-hidden />
            </button>
            <div
              role="tooltip"
              className={`absolute right-0 top-6 z-20 w-56 rounded-lg bg-slate-900 p-3 text-xs font-normal leading-relaxed text-white shadow-xl transition-opacity ${
                open
                  ? "opacity-100"
                  : "pointer-events-none opacity-0 group-hover:opacity-100"
              }`}
            >
              {description}
            </div>
          </div>
        </div>
        <p className="text-2xl font-bold">
          <SplitText text={value} />
        </p>
        {children}
      </Card.Content>
    </div>
  );
}
