import { useState } from "react";
import { motion } from "framer-motion";
import { PageTransition } from "../../../components/PageTransition";
import {
  daysAgoInputDate,
  formatMoney,
  todayInputDate,
} from "../../../lib/format";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Button, Card, Input } from "@heroui/react";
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
} from "lucide-react";
import { useDashboardStats } from "../queries";
import { useItemsRanking } from "../../orders/queries";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ORDER_STATUS_LABELS, type OrderStatus } from "../../orders/types";

// Colores hex por estatus para la dona (los de las columnas del Kanban,
// en version solida).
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
  const [from, setFrom] = useState(daysAgoInputDate(29));
  const [to, setTo] = useState(todayInputDate());

  const statsQuery = useDashboardStats({ from, to });
  const rankingQuery = useItemsRanking(from, to, 5, true);
  const stats = statsQuery.data ?? null;
  const kpis = stats?.kpis ?? null;
  const topItems = rankingQuery.data ?? [];
  const maxTopQuantity = Math.max(1, ...topItems.map((r) => r.quantity));

  const navigate = useNavigate();

  const setRange = (days: number) => {
    setFrom(daysAgoInputDate(days - 1));
    setTo(todayInputDate());
  };

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Dashboard"
          subtitle="Asi va el taller en el periodo elegido."
          kpis={[]}
        />

        {/* Filtros del periodo. */}
        <div className="flex flex-wrap items-end gap-2">
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-44"
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-44"
          />
          <Button size="sm" onPress={() => setRange(1)}>
            Hoy
          </Button>
          <Button size="sm" onPress={() => setRange(7)}>
            7 días
          </Button>
          <Button size="sm" onPress={() => setRange(30)}>
            30 días
          </Button>
        </div>

        {statsQuery.isLoading && (
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Cargando dashboard"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        )}
        {statsQuery.isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudo cargar el dashboard. Si tu usuario es USER, pide a un
            administrador que te dé permiso de lectura de pedidos.
          </p>
        )}

        {stats && kpis && (
          <>
            {/* KPIs del periodo. */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <KpiCard
                label="Pedidos en el periodo"
                value={String(kpis.ordersCount)}
                icon={ShoppingBag}
                gradient="from-blue-500 to-sky-400 dark:from-blue-500/50 dark:to-sky-400/50"
                description="Pedidos creados dentro del periodo elegido, sin contar los cancelados."
              />
              <KpiCard
                label="Ingresos del periodo"
                value={formatMoney(kpis.revenueCents)}
                icon={Banknote}
                gradient="from-[#FF2E7E] to-[#FF5C9E] dark:from-[#FF2E7E]/50 dark:to-[#FF5C9E]/50"
                description="Suma del total de los pedidos creados en el periodo, sin cancelados. Es lo vendido, no lo cobrado: un pedido a crédito cuenta por su total completo el día que se crea, aunque todavía no se haya pagado."
              />
              <KpiCard
                label="Cobrado en el periodo"
                value={formatMoney(kpis.collectedCents)}
                icon={HandCoins}
                gradient="from-emerald-600 to-green-400"
                description="Dinero que realmente entró en el periodo: efectivo en caja, transferencias, depósitos y anticipos. No cuenta lo vendido que aún no se cobra."
              />
              <KpiCard
                label="Ticket promedio"
                value={formatMoney(kpis.averageTicketCents)}
                icon={Receipt}
                gradient="from-violet-500 to-purple-400 dark:from-violet-500/50 dark:to-purple-400/50"
                description="Ingresos del periodo divididos entre los pedidos del periodo."
              />
              <KpiCard
                label="Entregados"
                value={String(kpis.deliveredCount)}
                icon={PackageCheck}
                gradient="from-emerald-500 to-teal-400 dark:from-emerald-500/50 dark:to-teal-400/50"
                description="Pedidos entregados dentro del periodo, según su fecha de entrega."
              />
              <KpiCard
                label="Pendientes ahora"
                value={String(kpis.pendingCount)}
                icon={Clock}
                gradient="from-amber-500 to-[#FFC400] dark:from-amber-500/50 dark:to-[#FFC400]/50"
                description="Pedidos activos en este momento (pendiente, diseño, corte, armado o listo para entrega). No depende del periodo elegido."
              />
              <KpiCard
                label="Crédito pendiente"
                value={formatMoney(kpis.pendingCreditCents)}
                icon={CreditCard}
                gradient="from-orange-500 to-amber-400 dark:from-orange-500/50 dark:to-amber-400/50"
                description="Saldo pendiente de todos los créditos que aún no están saldados. No depende del periodo elegido."
              />
            </div>

            {/* KPIs secundarios. */}
            <div className="grid gap-3 sm:grid-cols-3">
              <KpiCard
                label="Clientes nuevos"
                value={String(kpis.newCustomersCount)}
                icon={UserPlus}
                gradient="from-cyan-500 to-sky-400 dark:from-cyan-500/50 dark:to-sky-400/50"
                small
                description="Clientes que se registraron por primera vez dentro del periodo."
              />
              <KpiCard
                label="Créditos vencidos"
                value={String(kpis.overdueCreditsCount)}
                icon={AlarmClock}
                gradient="from-red-500 to-rose-400 dark:from-red-500/50 dark:to-rose-400/50"
                small
                description="Créditos con saldo pendiente cuya próxima fecha de cobro ya pasó."
              />
              <KpiCard
                label="Caja esperada"
                value={
                  kpis.cashExpectedCents === null
                    ? "Sin caja abierta"
                    : formatMoney(kpis.cashExpectedCents)
                }
                icon={Wallet}
                gradient="from-teal-600 to-cyan-500 dark:from-teal-600/50 dark:to-cyan-500/50"
                small
                description="Efectivo que debería haber en la caja abierta: apertura + ingresos − gastos. Si no hay caja abierta, muestra 'Sin caja abierta'."
              />
            </div>

            {/* Graficas. */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="dark:bg-zinc-900 bg-white border rounded-xl">
                <div className="flex-col items-start gap-1 px-6 pt-4 mb-4">
                  <h2 className="text-lg font-semibold dark:text-slate-200">
                    Ingresos por día
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {/* Lo que suman los pedidos creados cada día (sin cancelados). */}
                    Lo vendido (pedidos creados, sin cancelados) y lo cobrado
                    cada día.
                  </p>
                </div>
                <div className="px-6 pb-6">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.revenueByDay}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(d: string) => d.slice(5)}
                          tick={{ fill: "var(--axis-text)", fontSize: 14 }}
                        />
                        <YAxis
                          tickFormatter={(v: number) =>
                            `$${Math.round(v / 100)}`
                          }
                          tick={{ fill: "var(--axis-text)", fontSize: 14 }}
                        />
                        <Tooltip
                          formatter={(value) => formatMoney(Number(value))}
                          labelFormatter={(label) => `Día ${label}`}
                        />
                        <Bar
                          dataKey="revenueCents"
                          name="Ingresos"
                          fill="#FF2E7E"
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="collectedCents"
                          name="Cobrado"
                          fill="#10B981"
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="border rounded-xl dark:bg-zinc-900 bg-white">
                <div className="flex-col items-start gap-1 px-6 pt-4 mb-4">
                  <h2 className="text-lg font-semibold dark:text-slate-200">
                    Pedidos por estatus
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Foto actual del taller, todos los pedidos.
                  </p>
                </div>
                <Card.Content className="px-6 pb-6">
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

            {/* Top de articulos personalizados. */}
            <div className="border rounded-xl bg-white dark:bg-zinc-900">
              <div className="flex-col items-start gap-1 px-6 pt-6 mb-4">
                <h2 className="text-lg font-semibold dark:text-slate-200">
                  Lo más pedido
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-300">
                  Artículos personalizados (campo abierto) más solicitados en el
                  periodo.
                </p>
              </div>
              <div className="flex flex-col gap-3 px-6 pb-6">
                {rankingQuery.isLoading && (
                  <p className="text-sm text-slate-500">
                    Cargando top de artículos…
                  </p>
                )}
                {!rankingQuery.isLoading && topItems.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No hay artículos personalizados en este periodo.
                  </p>
                )}
                {topItems.map((r, i) => (
                  <div key={r.name}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold dark:text-slate-300">
                        <span
                          className={` inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${RANK_CLASSES[i + 1] ?? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                        >
                          {i + 1}
                        </span>
                        {r.name}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {r.quantity} uds. • {r.ordersCount} orden(es) •{" "}
                        {formatMoney(r.subtotalCents)}
                      </p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-500/80 dark:bg-blue-400/70"
                        style={{
                          width: `${Math.round((r.quantity / maxTopQuantity) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div>
                  <Button
                    onClick={() => {
                      navigate("/ranking");
                    }}
                  >
                    <span>Ver ranking completo</span>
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
          {char === " " ? " " : char}
        </motion.span>
      ))}
    </span>
  );
}

// KpiCard = tarjeta de un KPI con degradado, icono gigante de fondo
// (como marca de agua: blanco al 15%, recortado por el borde de la
// tarjeta, sin interacción) y el valor con efecto split text al aparecer.
function KpiCard({
  label,
  value,
  icon: Icon,
  gradient,
  small = false,
  description,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  gradient: string;
  small?: boolean;
  description: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`relative overflow-hidden rounded-xl border-0 bg-gradient-to-br text-white shadow-lg ${gradient}`}
    >
      <div className="relative flex flex-col gap-1 p-4">
        <p className="text-sm font-medium text-white/80">{label}</p>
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
            className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white"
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
        <p className={small ? "text-xl font-bold" : "text-2xl font-bold"}>
          <SplitText text={value} />
        </p>
      </div>
      {/* Icono decorativo: parte del fondo, no es un botón. */}
      <Icon
        aria-hidden
        className={`pointer-events-none absolute -bottom-4 -right-3 text-white/25 ${
          small ? "size-20" : "size-28"
        }`}
        strokeWidth={1.5}
      />
    </div>
  );
}
