import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type PageHeaderKpiTone =
  | "default"
  | "cyan"
  | "magenta"
  | "amber"
  | "green";

// PageHeaderKpi = kpiDelEncabezado: un indicador de la tira de KPIs.
// - label: etiqueta pequena que se ve encima del valor ("Total").
// - value: valor ya formateado como texto ("12", "$1,200", "—").
// - icon: icono de lucide-react (opcional) que se muestra a la izquierda.
// - tone: color de acento del icono y del valor (opcional, 'default').
export interface PageHeaderKpi {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: PageHeaderKpiTone;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  kpis: PageHeaderKpi[];
}

// Clases de tailwind por tono, fondo suave + color del icono y del valor
const TONE_CLASSES: Record<
  PageHeaderKpiTone,
  { iconBox: string; value: string }
> = {
  default: {
    iconBox:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    value: "text-slate-900 dark:text-slate-100",
  },
  cyan: {
    iconBox: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
    value: "text-cyan-700 dark:text-cyan-300",
  },
  magenta: {
    iconBox:
      "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300",
    value: "text-fuchsia-700 dark:text-fuchsia-300",
  },
  amber: {
    iconBox: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    value: "text-amber-700 dark:text-amber-300",
  },
  green: {
    iconBox:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    value: "text-emerald-700 dark:text-emerald-300",
  },
};

export const PageHeader = ({
  title,
  subtitle,
  actions,
  kpis,
}: PageHeaderProps) => {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h1>
          <div className=",t-2 h-1 w-20 rounded-full bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-yellow-500"></div>
          {subtitle && (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {kpis && kpis.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const tone = TONE_CLASSES[kpi.tone ?? "default"];
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {Icon && (
                  <span className={`rounded-lg p-2 ${tone.iconBox}`}>
                    <Icon size={20} />
                  </span>
                )}
                <div className="min-w-0">
                  <dt className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </dt>
                  <dd className={`text-xl font-bold ${tone.value}`}>
                    {kpi.value}
                  </dd>
                </div>
              </div>
            );
          })}
        </dl>
      )}
    </header>
  );
};
