// Definicion de cada pestaña: id (la llave de Tabs), etiqueta y el mensaje

import { useState, type ReactNode } from "react";
import {
  countMovementsByTab,
  filterMovementsByTab,
  paymentMethodLabel,
  resolveMovementMethod,
  type CashMovement,
  type CashMovementTab,
} from "../types";
import { ArrowRightLeft, Banknote, Landmark, Wallet } from "lucide-react";
import { formatDateTime, formatMoney } from "../../../lib/format";
import { Chip, Tabs } from "@heroui/react";

// cuando esa pestaña no tiene movimientos
const MOVEMENT_TABS: Array<{
  id: CashMovementTab;
  label: string;
  emptyText: string;
}> = [
  { id: "TODO", label: "Todo", emptyText: "Sin movimientos en esta sesión" },
  {
    id: "EFECTIVO",
    label: "En caja",
    emptyText: "Sin movimientos en efectivo en esta sesión",
  },
  {
    id: "TRANSFERENCIA",
    label: "Transferencias",
    emptyText: "Sin transferencias en esta sesión",
  },
  {
    id: "DEPOSITO",
    label: "Depósitos",
    emptyText: "Sin depósitos en esta sesión",
  },
];

// Color e icono del chip según el método: efectivo es lo normal
// (default), transferencia y depósito se distinguen para no
// mezclarlos con la gaveta. null (manual viejo) cae en efectivo.
const METHOD_CHIP: Record<
  "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO",
  { color: "default" | "accent" | "warning"; icon: ReactNode }
> = {
  EFECTIVO: { color: "default", icon: <Banknote size={14} /> },
  TRANSFERENCIA: { color: "accent", icon: <ArrowRightLeft size={14} /> },
  DEPOSITO: { color: "warning", icon: <Landmark size={14} /> },
};

// MovementRow = renglónDeMovimiento: concepto, fecha/hora, chip del
// método, cuenta destino si aplica y monto con signo y color
// (verde ingreso, rojo gasto).
function MovementRow({ movement }: { movement: CashMovement }) {
  const method = resolveMovementMethod(movement);
  const chip = METHOD_CHIP[method];
  const isIncome = movement.type === "INGRESO";

  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0 dark:border-zinc-800">
      <div className="flex min-w-0 flex-col items-start gap-1">
        <p className="font-medium text-zinc-700 dark:text-zinc-400">
          {movement.concept}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatDateTime(movement.createdAt)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {/* Método de pago: null (manual viejo) se muestra como Efectivo. */}
          <Chip size="sm" color={chip.color}>
            <span className="flex items-center gap-1 px-0.5 py-0.5 font-bold">
              {chip.icon}
              {paymentMethodLabel(movement.paymentMethod)}
            </span>
          </Chip>
          {/* Cuenta destino (transferencia/depósito): la etiqueta foto
              que guardó el backend ("Titular ····4821"). */}
          {movement.bankAccountLabel && (
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              {movement.bankAccountLabel}
            </span>
          )}
        </div>
      </div>
      <span
        className={`shrink-0 font-semibold tabular-nums ${
          isIncome
            ? "text-green-700 dark:text-green-400"
            : "text-red-700 dark:text-red-400"
        }`}
      >
        {isIncome ? "+" : "−"} {formatMoney(movement.amountCents)}
      </span>
    </div>
  );
}

// MovementsPanel = panelDeMovimientos: la lista de una pestaña, o su
// mensaje vacío si no hay movimientos de ese método.
function MovementsPanel({
  movements,
  emptyText,
}: {
  movements: CashMovement[];
  emptyText: string;
}) {
  if (movements.length === 0) {
    return (
      <p className="flex items-center gap-2 py-4 text-sm text-slate-500 dark:text-slate-400">
        <Wallet size={16} /> {emptyText}
      </p>
    );
  }
  return (
    <div className="flex flex-col">
      {movements.map((movement) => (
        <MovementRow key={movement.id} movement={movement} />
      ))}
    </div>
  );
}

// CashMovementsTabs = movimientosDeCajaConPestañas. Se monta en la
// página de Caja con los movimientos de la sesión abierta:
//   <CashMovementsTabs movements={session.movements ?? []} />
export function CashMovementsTabs({
  movements,
}: {
  movements: CashMovement[];
}) {
  // selectedTab = pestañaSeleccionada: estado interno controlado con
  // selectedKey/onSelectionChange de Tabs (la llave llega como Key;
  // aquí siempre es uno de nuestros ids, por eso el cast).
  const [selectedTab, setSelectedTab] = useState<CashMovementTab>("TODO");
  const counts = countMovementsByTab(movements);

  return (
    <div className="border rounded-xl border-slate-200 dark:border-zinc-900 p-2 bg-white dark:bg-zinc-900">
      <Tabs
        selectedKey={selectedTab}
        onSelectionChange={(key) => setSelectedTab(key as CashMovementTab)}
      >
        <Tabs.ListContainer>
          <Tabs.List
            aria-label="Movimientos por método de pago"
            className="p-0.5"
          >
            {MOVEMENT_TABS.map((tab) => (
              <Tabs.Tab className="text-xs" key={tab.id} id={tab.id}>
                {tab.label} ({counts[tab.id]})
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        {MOVEMENT_TABS.map((tab) => (
          <Tabs.Panel
            key={tab.id}
            id={tab.id}
            className="pt-2 max-h-[250px] min-h-[250px] overflow-x-auto"
          >
            <MovementsPanel
              movements={filterMovementsByTab(movements, tab.id)}
              emptyText={tab.emptyText}
            />
          </Tabs.Panel>
        ))}
      </Tabs>
    </div>
  );
}
