// ---------------------------------------------------------------------------
// CreditCorteView = Vista del Corte de Créditos (el corte de cobro de
// los sábados).
//
// Muestra solo créditos con saldo, agrupados por cliente con los
// vencidos primero (así los manda GET /credits/corte; aquí se reordena
// igual por seguridad, sin tocar los datos):
// - KPIs: Por cobrar / Al corriente / Vencido / Clientes con saldo.
// - Tarjeta por cliente: totales (total / abonado / debe) y sus
//   créditos con barra de avance, vencimiento, chip de estatus y
//   botón de WhatsApp por crédito (estado si va al corriente, aviso
//   de vencido en rojo si ya venció).
// - "Ver detalle" abre el CreditDetailDialog (ahí se registra el
//   abono). Si la página padre ya maneja el detalle, puede pasar
//   onSelectCredit y la vista no monta el diálogo.
//
// Montaje: pestaña "Corte" dentro de la página de Créditos
// (/imprenta/creditos) con withHeader={false} si la página ya trae su
// PageHeader, o como ruta propia (/imprenta/creditos/corte) tal cual.
// ---------------------------------------------------------------------------

import { useState } from "react";
import { Button } from "@heroui/react";
import {
  CalendarDays,
  CircleCheck,
  CreditCard,
  MessageCircle,
  TriangleAlert,
  UserRound,
  Wallet,
} from "lucide-react";
import type { Credit, CreditCorteCliente } from "../types";
import { formatMoney } from "../../../lib/format";
import { creditWhatsappUrl, formatLongDateEs } from "../credit-whatsapp";
// import { useCreditCorte } from "../queries";
import { PageHeader } from "../../../components/ui/PageHeader";
import { EmptyState } from "../../../components/ui/EmptyState";
import { CreditDetailDialog } from "./CreditDetailDialog";
import {
  CreditIconBadge,
  creditPaidPercent,
  CreditProgressBar,
  CreditStatusChip,
} from "./CreditUi";
import { useCreditCorte } from "../queries";

interface CreditCorteViewProps {
  // withHeader = conEncabezado: muestra el PageHeader propio con los
  // KPIs. En una pestaña de la página de Créditos se apaga y los KPIs
  // se muestran como tira propia (la página ya trae su título).
  withHeader?: boolean;
  // onSelectCredit = alElegirCredito: si la página padre abre el
  // detalle por su cuenta, recibe el id; si no viene, la vista monta
  // el CreditDetailDialog ella misma.
  onSelectCredit?: (creditId: string) => void;
}

// sortCredits = ordenarCreditos: vencidos primero y, entre iguales, el
// que vence antes. El backend ya ordena así; esto solo garantiza que
// la vista cumpla "vencidos primero" aunque el orden cambie.
const sortCredits = (credits: Credit[]): Credit[] =>
  [...credits].sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    return a.dueDate.localeCompare(b.dueDate);
  });

// sortClientes = ordenarClientes: primero los que tienen saldo vencido
// (el que más debe vencido, hasta arriba).
const sortClientes = (clientes: CreditCorteCliente[]): CreditCorteCliente[] =>
  [...clientes].sort((a, b) => b.overdueCents - a.overdueCents);

// CreditRow = renglón de un crédito dentro de la tarjeta del cliente:
// folio, chip, vencimiento, avance, montos y acciones.
const CreditRow = ({
  credit,
  onSelect,
}: {
  credit: Credit;
  onSelect: (creditId: string) => void;
}) => {
  const percent = creditPaidPercent(credit.totalCents, credit.paidCents);
  return (
    <div
      className={`flex flex-col gap-2.5 rounded-lg border p-3 ${
        credit.isOverdue
          ? "border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40"
          : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <CreditIconBadge
          icon={CreditCard}
          tone={credit.isOverdue ? "red" : "green"}
          size="sm"
        />
        <span className="font-semibold">
          {credit.orderFolio ? `Pedido ${credit.orderFolio}` : "Crédito"}
        </span>
        <CreditStatusChip credit={credit} />
        <span className="ml-auto text-sm">
          Debe{" "}
          <strong
            className={
              credit.isOverdue ? "text-rose-700 dark:text-rose-300" : ""
            }
          >
            {formatMoney(credit.remainingCents)}
          </strong>
        </span>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <CalendarDays size={14} />
        {credit.isOverdue
          ? `Venció el ${formatLongDateEs(credit.dueDate)}`
          : `Vence el ${formatLongDateEs(credit.dueDate)}`}
        <span aria-hidden="true">·</span> Plazo de {credit.weeks} semanas
      </p>

      <CreditProgressBar
        totalCents={credit.totalCents}
        paidCents={credit.paidCents}
        isOverdue={credit.isOverdue}
        label={`Avance del crédito ${credit.orderFolio ?? credit.id}: ${percent}% abonado`}
      />
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Total {formatMoney(credit.totalCents)} · Abonado{" "}
        {formatMoney(credit.paidCents)} ({percent}%) · Debe{" "}
        {formatMoney(credit.remainingCents)}
      </p>

      <div className="flex flex-wrap gap-2">
        {/* WhatsApp: estado al corriente en verde; aviso de vencido en
            rojo, para que se distinga antes de enviarlo. */}
        <a
          href={creditWhatsappUrl(credit)}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
            credit.isOverdue
              ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          }`}
        >
          <MessageCircle size={14} />
          {credit.isOverdue
            ? "Avisar vencido por WhatsApp"
            : "Enviar estado por WhatsApp"}
        </a>
        <Button
          variant="secondary"
          size="sm"
          onPress={() => onSelect(credit.id)}
        >
          Ver detalle
        </Button>
      </div>
    </div>
  );
};

// ClienteCard = tarjeta del cliente: quién es, cuánto debe en total y
// sus créditos con saldo.
const ClienteCard = ({
  cliente,
  onSelect,
}: {
  cliente: CreditCorteCliente;
  onSelect: (creditId: string) => void;
}) => (
  <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <div className="flex flex-wrap items-center gap-3">
      <CreditIconBadge icon={UserRound} tone="cyan" />
      <div className="min-w-0">
        <h2 className="truncate font-semibold text-slate-900 dark:text-slate-100">
          {cliente.customer.name}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {cliente.customer.phone}
        </p>
      </div>
      <div className="ml-auto text-right">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Debe en total
        </p>
        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {formatMoney(cliente.remainingCents)}
        </p>
        {cliente.overdueCents > 0 && (
          <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
            Vencido: {formatMoney(cliente.overdueCents)}
          </p>
        )}
      </div>
    </div>

    <p className="text-xs text-slate-500 dark:text-slate-400">
      Total {formatMoney(cliente.totalCents)} · Abonado{" "}
      {formatMoney(cliente.paidCents)} · Debe{" "}
      {formatMoney(cliente.remainingCents)}
    </p>

    <div className="flex flex-col gap-2">
      {sortCredits(cliente.credits).map((credit) => (
        <CreditRow key={credit.id} credit={credit} onSelect={onSelect} />
      ))}
    </div>
  </section>
);

export const CreditCorteView = ({
  withHeader = true,
  onSelectCredit,
}: CreditCorteViewProps) => {
  const { data, isLoading, isError, refetch } = useCreditCorte();
  // selectedCreditId = crédito elegido para ver el detalle aquí mismo
  // (solo si la página padre no maneja el detalle con onSelectCredit).
  const [selectedCreditId, setSelectedCreditId] = useState<string | null>(null);

  const handleSelect = (creditId: string) => {
    if (onSelectCredit) onSelectCredit(creditId);
    else setSelectedCreditId(creditId);
  };

  const resumen = data?.resumen;
  const clientes = data ? sortClientes(data.clientes) : [];

  // kpis = indicadores del corte; sin datos todavía muestran "—".
  const kpis = [
    {
      label: "Por cobrar",
      value: resumen ? formatMoney(resumen.totalPorCobrarCents) : "—",
      icon: Wallet,
      tone: "cyan" as const,
    },
    {
      label: "Al corriente",
      value: resumen ? formatMoney(resumen.alCorrienteCents) : "—",
      icon: CircleCheck,
      tone: "green" as const,
    },
    {
      label: "Vencido",
      value: resumen ? formatMoney(resumen.vencidoCents) : "—",
      icon: TriangleAlert,
      tone: "amber" as const,
    },
    {
      label: "Clientes con saldo",
      value: resumen ? String(resumen.clientesConSaldo) : "—",
      icon: UserRound,
      tone: "default" as const,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {withHeader ? (
        <PageHeader
          title="Corte de créditos"
          subtitle={
            resumen && resumen.creditosVencidos > 0
              ? `Créditos con saldo por cliente, vencidos primero. Hay ${resumen.creditosVencidos} crédito(s) vencido(s) por cobrar.`
              : "Créditos con saldo por cliente, vencidos primero. El corte de cobro es los sábados."
          }
          kpis={kpis}
        />
      ) : (
        // Sin encabezado propio (pestaña dentro de Créditos): solo la
        // tira de KPIs, porque la página ya trae su PageHeader.
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <CreditIconBadge
                icon={kpi.icon}
                tone={
                  kpi.label === "Vencido"
                    ? "red"
                    : kpi.label === "Al corriente"
                      ? "green"
                      : "cyan"
                }
              />
              <div className="min-w-0">
                <dt className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </dt>
                <dd className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {kpi.value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      )}

      {isLoading && (
        <div
          className="flex animate-pulse flex-col gap-3"
          aria-label="Cargando corte de créditos"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            No se pudo cargar el corte de créditos.
          </p>
          <Button variant="secondary" size="sm" onPress={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      )}

      {data && clientes.length === 0 && (
        <EmptyState
          icon={CircleCheck}
          title="Sin créditos con saldo"
          description="Nadie debe nada: todos los créditos están saldados. El próximo corte es el sábado."
        />
      )}

      {clientes.map((cliente) => (
        <ClienteCard
          key={cliente.customer.id}
          cliente={cliente}
          onSelect={handleSelect}
        />
      ))}

      {/* Detalle del crédito elegido (con su registro de abono), solo
          cuando la página padre no lo maneja por su cuenta. */}
      {!onSelectCredit && selectedCreditId && (
        <CreditDetailDialog
          creditId={selectedCreditId}
          onClose={() => setSelectedCreditId(null)}
        />
      )}
    </div>
  );
};
