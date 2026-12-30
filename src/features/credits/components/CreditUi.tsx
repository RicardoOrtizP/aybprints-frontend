import { Chip } from "@heroui/react";
import { creditStatusText, type Credit } from "../types";
import type { LucideIcon } from "lucide-react";

// CreditIconTone = tono de icono: color del cuadrito suave según el tema.
export type CreditIconTone =
  | "cyan"
  | "amber"
  | "green"
  | "violet"
  | "red"
  | "slate";

const ICON_TONE_CLASSES: Record<CreditIconTone, string> = {
  cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  amber: "bg-amber-400/15 text-amber-600 dark:text-amber-400",
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  red: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  slate: "bg-slate-500/10 text-slate-500 dark:text-slate-400",
};

// CreditIconBadge = insignia de icono: cuadrito suave con icono, igual
// que el IconBadge del detalle de la orden (medida y color fijos).
export const CreditIconBadge = ({
  icon: Icon,
  tone,
  size = "md",
}: {
  icon: LucideIcon;
  tone: CreditIconTone;
  size?: "sm" | "md";
}) => {
  const boxClass =
    size === "sm"
      ? "h-[26px] w-[26px] rounded-lg"
      : "h-[34px] w-[34px] rounded-[10px]";
  return (
    <span
      className={`grid flex-none place-items-center ${boxClass} ${ICON_TONE_CLASSES[tone]}`}
    >
      <Icon size={size === "sm" ? 15 : 18} />
    </span>
  );
};

// CreditStatusChip = chip de estatus: "Al corriente" en verde, "Vencido
// hace N días" en rojo y "Saldado" en neutro.
export const CreditStatusChip = ({
  credit,
}: {
  credit: Pick<Credit, "status" | "daysOverdue">;
}) => (
  <Chip
    color={
      credit.status === "VENCIDO"
        ? "danger"
        : credit.status === "AL_CORRIENTE"
          ? "success"
          : "default"
    }
  >
    {creditStatusText(credit)}
  </Chip>
);

// creditPaidPercent = porcentajeAbonado: cuánto del total ya se abonó
// (0..100, para la barra de avance y el texto "% abonado").
export const creditPaidPercent = (
  totalCents: number,
  paidCents: number,
): number =>
  totalCents > 0
    ? Math.min(100, Math.round((paidCents / totalCents) * 100))
    : 0;

// CreditProgressBar = barra de avance: lo abonado sobre el total. Verde
// si va al corriente, roja si está vencido (el atraso se ve de un vistazo).
export const CreditProgressBar = ({
  totalCents,
  paidCents,
  isOverdue = false,
  label,
}: {
  totalCents: number;
  paidCents: number;
  isOverdue?: boolean;
  // label = etiqueta accesible de la barra (ej. "Avance del crédito FOL…").
  label: string;
}) => {
  const percent = creditPaidPercent(totalCents, paidCents);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
    >
      <div
        className={`h-full rounded-full ${isOverdue ? "bg-rose-500" : "bg-emerald-500"}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};
