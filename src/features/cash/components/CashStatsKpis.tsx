import { Card } from "@heroui/react";
import type { ReactNode } from "react";
import { CASH_CLOSING_LABELS, type CashStats } from "../types";
import { Banknote, CalendarDays, Scale, TrendingUp } from "lucide-react";
import { formatMoney } from "../../../lib/format";
import { IncomeByMethodBreakdown } from "./IncomeByMethodBreakdown";

type KpiProps = {
  label: string;
  value: string;
  sub: string;
  icon: ReactNode;
  tone?: "default" | "green" | "red";
};

const toneClass = (tone: KpiProps["tone"]): string => {
  if (tone === "green") return "text-green-700 dark:text-green-400";
  if (tone === "red") return "text-red-500 dark:text-red-400";
  return "text-slate-900 dark:text-slate-100";
};

function KpiCard({ label, value, sub, icon, tone = "default" }: KpiProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100! text-slate-600 dark:bg-zinc-800 dark:text-slate-300">
        {icon}
      </span>
      <div className="flex flex-col items-start justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className={`text-2xl font-bold tabular-nums ${toneClass(tone)}`}>
          {value}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {sub}
        </span>
      </div>
    </div>
  );
}

export function CashStatsKpis({ stats }: { stats: CashStats }) {
  const differenceTone: KpiProps["tone"] =
    stats.totalDifferenceCents > 0
      ? "green"
      : stats.totalCountedCents < 0
        ? "red"
        : "default";
  const netTone: KpiProps["tone"] =
    stats.netCents > 0 ? "green" : stats.netCents < 0 ? "red" : "default";

  // Desgloce por tipo de cierre: solo los tipos con sesiones en el periodo
  const breakdown = (
    Object.keys(stats.byClosingType) as Array<keyof typeof stats.byClosingType>
  )
    .filter((t) => stats.byClosingType[t] > 0)
    .map((t) => `${CASH_CLOSING_LABELS[t]}: ${stats.byClosingType[t]}`)
    .join(" · ");
  // Desglose por método: solo se muestra cuando hay datos (algún ingreso con método). El
  // listado del historial No trae movimientos, asi que ahí el desgloce queda en 0 y se oculta en vez de mostrar tres ceros
  // que parecerían reales. Los KPIs de arriba no cambian: el esperado, el contado y la diferencia siguen siendo efectivo
  const incomeByMehtodTotal =
    stats.incomeByMethod.EFECTIVO +
    stats.incomeByMethod.TRANSFERENCIA +
    stats.incomeByMethod.DEPOSITO;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Sesiones cerradas"
          value={String(stats.totalSessions)}
          sub={`${stats.sessionsWithShortage} con faltamte · ${stats.sessionsExact} exactas`}
          icon={<CalendarDays size={20} />}
        />
        <KpiCard
          label="Movimiento neto"
          value={formatMoney(stats.netCents)}
          sub="Esperado − apertura (ingresos − gastos)"
          icon={<TrendingUp size={20} />}
          tone={netTone}
        />
        <KpiCard
          label="Total contado"
          value={formatMoney(stats.totalCountedCents)}
          sub="Suma de los arqueos del periodo"
          icon={<Banknote size={20} />}
        />
        <KpiCard
          label="Diferencia total"
          value={formatMoney(stats.totalDifferenceCents)}
          sub={`Promedio por sesión: ${formatMoney(stats.averageDifferenceCents)}`}
          icon={<Scale size={20} />}
          tone={differenceTone}
        />
      </div>
      {breakdown && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {breakdown}
        </p>
      )}
      {incomeByMehtodTotal > 0 && (
        <IncomeByMethodBreakdown incomeByMethod={stats.incomeByMethod} />
      )}
    </div>
  );
}
